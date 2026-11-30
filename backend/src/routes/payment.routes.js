import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { getPaymentGateway } from '../services/paymentService.js';
import { getActiveLockForStudent, releaseRoomLock } from '../services/roomLockService.js';
import { streamPaymentReceiptPdf } from '../services/receiptService.js';
import { generateReceiptNumber } from '../utils/receiptNumber.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

router.get('/room-fee-options', requireAuth, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const fees = await prisma.feeSetting.findMany({
      where: { isActive: true, key: { in: ['ROOM_FEE_STANDARD', 'ROOM_FEE_ITCA'] } },
      orderBy: { amountInr: 'asc' },
    });

    const isItca = Boolean(req.user.student?.branch?.isItcaTier);
    const recommendedKey = isItca ? 'ROOM_FEE_ITCA' : 'ROOM_FEE_STANDARD';

    res.json({
      options: fees,
      recommendedKey,
    });
  } catch (err) {
    next(err);
  }
});

const createOrderSchema = z.object({
  paymentFor: z.enum(['ROOM_FEE', 'MESS_DUES']),
  feeTierKey: z.enum(['ROOM_FEE_STANDARD', 'ROOM_FEE_ITCA']).optional(),
  lockId: z.string().optional(),
  messBillIds: z.array(z.string()).optional(),
});

router.post(
  '/create-order',
  requireAuth,
  requireRole('STUDENT'),
  validateBody(createOrderSchema),
  async (req, res, next) => {
    try {
      const student = req.user.student;
      const { paymentFor, feeTierKey, lockId, messBillIds } = req.validated;
      const gateway = getPaymentGateway();

      let amountInr = 0;
      let metadata = {};
      let resolvedFeeKey = null;

      if (paymentFor === 'ROOM_FEE') {
        const existingAlloc = await prisma.roomAllocation.findUnique({
          where: { studentId: student.id },
        });
        if (existingAlloc?.status === 'ACTIVE') {
          return res.status(409).json({ error: 'You have already been allocated a room.' });
        }

        const activeLock = await getActiveLockForStudent(student.id);
        if (!activeLock || (lockId && activeLock.id !== lockId)) {
          return res.status(400).json({
            error: 'Your room reservation lock has expired or was not found. Please select a room again.',
          });
        }

        // Compute fee server-side from FeeSetting table (never trust client price)
        const selectedKey =
          feeTierKey || (student.branch?.isItcaTier ? 'ROOM_FEE_ITCA' : 'ROOM_FEE_STANDARD');
        const feeSetting = await prisma.feeSetting.findUnique({
          where: { key: selectedKey },
        });
        if (!feeSetting || !feeSetting.isActive) {
          return res.status(400).json({ error: 'Selected fee configuration is currently unavailable.' });
        }

        amountInr = feeSetting.amountInr;
        resolvedFeeKey = feeSetting.key;
        metadata = { lockId: activeLock.id, roomId: activeLock.roomId };
      } else {
        if (!messBillIds || messBillIds.length === 0) {
          return res.status(400).json({ error: 'Please select at least one pending mess bill to pay.' });
        }

        const bills = await prisma.messBill.findMany({
          where: {
            id: { in: messBillIds },
            studentId: student.id,
            status: 'PENDING',
          },
        });

        if (bills.length !== messBillIds.length) {
          return res.status(400).json({
            error: 'One or more selected mess bills are already paid or invalid.',
          });
        }

        amountInr = bills.reduce((sum, b) => sum + b.amountInr, 0);
        metadata = { messBillIds: bills.map((b) => b.id) };
      }

      const receiptNumber = generateReceiptNumber();
      const order = await gateway.createOrder({
        amountInr,
        receiptNumber,
        notes: {
          studentId: student.id,
          registrationNumber: student.registrationNumber,
          paymentFor,
        },
      });

      const payment = await prisma.payment.create({
        data: {
          receiptNumber,
          studentId: student.id,
          paymentFor,
          amountInr,
          mode: 'ONLINE',
          status: 'CREATED',
          gatewayName: gateway.getGatewayName(),
          gatewayOrderId: order.orderId,
          feeTierKey: resolvedFeeKey,
          metadataJson: JSON.stringify(metadata),
        },
      });

      res.status(201).json({
        paymentId: payment.id,
        receiptNumber: payment.receiptNumber,
        orderId: order.orderId,
        amountPaise: order.amountPaise,
        amountInr,
        currency: order.currency,
        gatewayKeyId: gateway.getPublicKey(),
        simulated: order.simulated,
        student: {
          fullName: student.fullName,
          email: student.email,
          mobileNumber: student.mobileNumber,
          registrationNumber: student.registrationNumber,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

const verifyPaymentSchema = z.object({
  paymentId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

router.post(
  '/verify',
  requireAuth,
  requireRole('STUDENT'),
  validateBody(verifyPaymentSchema),
  async (req, res, next) => {
    try {
      const student = req.user.student;
      const { paymentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
        req.validated;

      const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
      if (!payment || payment.studentId !== student.id) {
        return res.status(404).json({ error: 'Payment record not found.' });
      }
      if (payment.status === 'SUCCESS') {
        return res.json({ message: 'Payment already verified.', payment });
      }
      if (payment.gatewayOrderId !== razorpay_order_id) {
        return res.status(400).json({ error: 'Order ID mismatch.' });
      }

      const gateway = getPaymentGateway();
      const isValid = gateway.verifySignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      });

      if (!isValid) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED' },
        });
        if (payment.paymentFor === 'ROOM_FEE') {
          await releaseRoomLock({ studentId: student.id });
        }
        return res.status(400).json({ error: 'Payment signature verification failed.' });
      }

      const metadata = JSON.parse(payment.metadataJson || '{}');
      const now = new Date();

      const updatedPayment = await prisma.$transaction(async (tx) => {
        const settled = await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: 'SUCCESS',
            gatewayPaymentId: razorpay_payment_id,
            gatewaySignature: razorpay_signature,
            paidAt: now,
          },
        });

        if (payment.paymentFor === 'ROOM_FEE') {
          const lock = await tx.roomLock.findUnique({ where: { id: metadata.lockId } });
          const room = await tx.room.findUnique({ where: { id: metadata.roomId } });

          if (!room) {
            throw new Error('Reserved room no longer exists.');
          }
          if (room.currentOccupancy >= room.capacity) {
            throw new Error('Room capacity was reached before payment settled. Please contact the office for refund/reallocation.');
          }

          await tx.room.update({
            where: { id: room.id },
            data: { currentOccupancy: { increment: 1 } },
          });

          if (lock && lock.status === 'ACTIVE') {
            await tx.roomLock.update({
              where: { id: lock.id },
              data: { status: 'CONVERTED' },
            });
          }

          await tx.roomAllocation.create({
            data: {
              studentId: student.id,
              roomId: room.id,
              paymentId: settled.id,
              status: 'ACTIVE',
            },
          });
        } else if (payment.paymentFor === 'MESS_DUES' && Array.isArray(metadata.messBillIds)) {
          await tx.messBill.updateMany({
            where: {
              id: { in: metadata.messBillIds },
              studentId: student.id,
              status: 'PENDING',
            },
            data: {
              status: 'PAID',
              paymentId: settled.id,
            },
          });
        }

        return settled;
      });

      await logAudit({
        actorUserId: req.user.id,
        actorRole: 'STUDENT',
        actorName: student.fullName,
        action: 'ONLINE_PAYMENT_SUCCESS',
        entityType: 'Payment',
        entityId: updatedPayment.id,
        details: {
          receiptNumber: updatedPayment.receiptNumber,
          paymentFor: updatedPayment.paymentFor,
          amountInr: updatedPayment.amountInr,
        },
        ipAddress: req.ip,
      });

      const fullPayment = await prisma.payment.findUnique({
        where: { id: updatedPayment.id },
        include: {
          allocation: { include: { room: { include: { block: true } } } },
          messBills: true,
        },
      });

      res.json({
        message: 'Payment verified and confirmed!',
        payment: fullPayment,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Helper endpoint ONLY available when RAZORPAY_KEY_ID is not configured (local dev simulator)
router.post('/simulate-test-signature', requireAuth, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const gateway = getPaymentGateway();
    if (!gateway.isSimulatedMode()) {
      return res.status(403).json({ error: 'Test simulator is disabled when live Razorpay keys are active.' });
    }
    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ error: 'orderId is required.' });
    }
    const fakePaymentId = `pay_test_${Date.now()}`;
    const signature = gateway.computeSignature(orderId, fakePaymentId);
    res.json({
      razorpay_order_id: orderId,
      razorpay_payment_id: fakePaymentId,
      razorpay_signature: signature,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/fail', requireAuth, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const { paymentId } = req.body;
    if (paymentId) {
      const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
      if (payment && payment.studentId === req.user.student.id && payment.status === 'CREATED') {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED' },
        });
        if (payment.paymentFor === 'ROOM_FEE') {
          await releaseRoomLock({ studentId: req.user.student.id });
        }
      }
    }
    res.json({ message: 'Payment cancelled and any room lock has been released.' });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/receipt', requireAuth, async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: {
        student: { include: { college: true, branch: true, degree: true } },
        allocation: { include: { room: { include: { block: true } } } },
        messBills: true,
        cashier: true,
      },
    });

    if (!payment || payment.status !== 'SUCCESS') {
      return res.status(404).json({ error: 'Receipt not found.' });
    }

    const isOwner = req.user.role === 'STUDENT' && req.user.student?.id === payment.studentId;
    const isStaff = ['HOSTEL_MANAGER', 'CASHIER', 'ADMIN'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({ error: 'You are not authorized to download this receipt.' });
    }

    streamPaymentReceiptPdf({ payment, res });
  } catch (err) {
    next(err);
  }
});

export default router;
