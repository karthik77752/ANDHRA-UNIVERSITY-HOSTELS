import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  studentRegistrationSchema,
  createStudentAccount,
} from '../services/studentRegistrationService.js';
import { resolveAssignedBlock } from '../services/blockAssignmentService.js';
import { getActiveLockForStudent, expireStaleLocks } from '../services/roomLockService.js';
import { generateReceiptNumber } from '../utils/receiptNumber.js';
import { logAudit } from '../services/auditService.js';
import { sortRoomsNaturally } from '../utils/sortRooms.js';

const router = express.Router();

router.use(requireAuth, requireRole('CASHIER'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const cashierId = req.user.employee.id;

    const [todayAll, cashierOwnLogs] = await Promise.all([
      prisma.payment.findMany({
        where: {
          status: 'SUCCESS',
          paidAt: { gte: startOfToday },
        },
        select: { mode: true, amountInr: true },
      }),
      prisma.payment.findMany({
        where: {
          cashierId,
          status: 'SUCCESS',
        },
        include: {
          student: { select: { fullName: true, registrationNumber: true } },
          allocation: { include: { room: { include: { block: true } } } },
          messBills: true,
        },
        orderBy: { paidAt: 'desc' },
        take: 25,
      }),
    ]);

    const todayCash = todayAll
      .filter((p) => p.mode === 'CASH')
      .reduce((acc, p) => acc + p.amountInr, 0);
    const todayOnline = todayAll
      .filter((p) => p.mode === 'ONLINE')
      .reduce((acc, p) => acc + p.amountInr, 0);

    res.json({
      summary: {
        todayCashInr: todayCash,
        todayOnlineInr: todayOnline,
        todayTotalInr: todayCash + todayOnline,
        todayCashCount: todayAll.filter((p) => p.mode === 'CASH').length,
        todayOnlineCount: todayAll.filter((p) => p.mode === 'ONLINE').length,
      },
      transactions: cashierOwnLogs,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/students/register',
  validateBody(studentRegistrationSchema),
  async (req, res, next) => {
    try {
      const { user, student } = await createStudentAccount(req.validated);
      const { block } = await resolveAssignedBlock(student);

      await logAudit({
        actorUserId: req.user.id,
        actorRole: 'CASHIER',
        actorName: req.user.employee.fullName,
        action: 'WALKIN_STUDENT_REGISTERED',
        entityType: 'Student',
        entityId: student.id,
        details: { registrationNumber: student.registrationNumber, assignedBlock: block?.code },
        ipAddress: req.ip,
      });

      res.status(201).json({
        message: `Student ${student.fullName} (${student.registrationNumber}) registered successfully.`,
        student,
        assignedBlock: block,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/students/search', async (req, res, next) => {
  try {
    const regNo = String(req.query.regNo || '').trim().toUpperCase();
    if (!regNo) {
      return res.status(400).json({ error: 'Please enter a registration number to search.' });
    }

    await expireStaleLocks();

    const student = await prisma.student.findUnique({
      where: { registrationNumber: regNo },
      include: {
        college: true,
        branch: true,
        degree: true,
        allocation: {
          where: { status: 'ACTIVE' },
          include: { room: { include: { block: true } }, payment: true },
        },
        messBills: {
          orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
          include: { payment: true },
        },
      },
    });

    if (!student) {
      return res.status(404).json({ error: `No student found with registration number "${regNo}".` });
    }

    const [{ block }, activeLock, feeSettings] = await Promise.all([
      resolveAssignedBlock(student),
      getActiveLockForStudent(student.id),
      prisma.feeSetting.findMany({
        where: { isActive: true, key: { in: ['ROOM_FEE_STANDARD', 'ROOM_FEE_ITCA'] } },
        orderBy: { amountInr: 'asc' },
      }),
    ]);

    let availableRooms = [];
    if (block && !student.allocation) {
      const now = new Date();
      const rooms = await prisma.room.findMany({
        where: { blockId: block.id, isActive: true },
        include: {
          locks: { where: { status: 'ACTIVE', expiresAt: { gt: now } } },
        },
        orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      });
      availableRooms = sortRoomsNaturally(rooms).filter((r) => {
        const otherLocks = r.locks.filter((l) => l.studentId !== student.id).length;
        return r.currentOccupancy + otherLocks < r.capacity;
      });
    }

    res.json({
      student,
      assignedBlock: block,
      activeLock,
      availableRooms,
      feeOptions: feeSettings,
      recommendedFeeKey: student.branch?.isItcaTier ? 'ROOM_FEE_ITCA' : 'ROOM_FEE_STANDARD',
    });
  } catch (err) {
    next(err);
  }
});

const cashPaymentSchema = z.object({
  studentId: z.string().min(1),
  paymentFor: z.enum(['ROOM_FEE', 'MESS_DUES']),
  feeTierKey: z.enum(['ROOM_FEE_STANDARD', 'ROOM_FEE_ITCA']).optional(),
  roomId: z.string().optional(),
  messBillIds: z.array(z.string()).optional(),
  amountReceived: z.number().int().positive('Please enter a valid cash amount received.'),
});

router.post(
  '/payments/cash',
  validateBody(cashPaymentSchema),
  async (req, res, next) => {
    try {
      const { studentId, paymentFor, feeTierKey, roomId, messBillIds, amountReceived } =
        req.validated;
      const cashier = req.user.employee;

      const student = await prisma.student.findUnique({
        where: { id: studentId },
        include: { branch: true, allocation: true },
      });
      if (!student) {
        return res.status(404).json({ error: 'Student not found.' });
      }

      const receiptNumber = generateReceiptNumber();
      const now = new Date();

      const payment = await prisma.$transaction(async (tx) => {
        if (paymentFor === 'ROOM_FEE') {
          if (student.allocation && student.allocation.status === 'ACTIVE') {
            const err = new Error('This student already has an allocated room.');
            err.statusCode = 409;
            throw err;
          }

          const tierKey =
            feeTierKey || (student.branch?.isItcaTier ? 'ROOM_FEE_ITCA' : 'ROOM_FEE_STANDARD');
          const feeSetting = await tx.feeSetting.findUnique({ where: { key: tierKey } });
          if (!feeSetting || !feeSetting.isActive) {
            const err = new Error('Selected fee tier is not active.');
            err.statusCode = 400;
            throw err;
          }

          if (amountReceived !== feeSetting.amountInr) {
            const err = new Error(
              `Exact fee amount is ₹${feeSetting.amountInr.toLocaleString('en-IN')}. Entered cash amount does not match.`
            );
            err.statusCode = 400;
            throw err;
          }

          // Determine target room: explicit roomId or student's active lock
          await tx.roomLock.updateMany({
            where: { status: 'ACTIVE', expiresAt: { lte: now } },
            data: { status: 'EXPIRED' },
          });

          const activeLock = await tx.roomLock.findFirst({
            where: { studentId: student.id, status: 'ACTIVE', expiresAt: { gt: now } },
          });

          const targetRoomId = roomId || activeLock?.roomId;
          if (!targetRoomId) {
            const err = new Error('Please select an available room for this student.');
            err.statusCode = 400;
            throw err;
          }

          const room = await tx.room.findUnique({
            where: { id: targetRoomId },
            include: {
              locks: { where: { status: 'ACTIVE', expiresAt: { gt: now } } },
            },
          });

          if (!room || !room.isActive) {
            const err = new Error('Selected room is not available.');
            err.statusCode = 404;
            throw err;
          }

          const locksByOthers = room.locks.filter((l) => l.studentId !== student.id).length;
          if (room.currentOccupancy + locksByOthers >= room.capacity) {
            const err = new Error('Selected room is currently full or locked by another student.');
            err.statusCode = 409;
            throw err;
          }

          const createdPayment = await tx.payment.create({
            data: {
              receiptNumber,
              studentId: student.id,
              paymentFor: 'ROOM_FEE',
              amountInr: feeSetting.amountInr,
              mode: 'CASH',
              status: 'SUCCESS',
              feeTierKey: tierKey,
              cashierId: cashier.id,
              paidAt: now,
            },
          });

          await tx.room.update({
            where: { id: room.id },
            data: { currentOccupancy: { increment: 1 } },
          });

          await tx.roomLock.updateMany({
            where: { studentId: student.id, status: 'ACTIVE' },
            data: { status: 'CONVERTED' },
          });

          await tx.roomAllocation.create({
            data: {
              studentId: student.id,
              roomId: room.id,
              paymentId: createdPayment.id,
              status: 'ACTIVE',
            },
          });

          return createdPayment;
        } else {
          if (!messBillIds || messBillIds.length === 0) {
            const err = new Error('Please select at least one pending mess bill.');
            err.statusCode = 400;
            throw err;
          }

          const bills = await tx.messBill.findMany({
            where: {
              id: { in: messBillIds },
              studentId: student.id,
              status: 'PENDING',
            },
          });

          if (bills.length !== messBillIds.length) {
            const err = new Error('One or more selected mess bills are already paid or invalid.');
            err.statusCode = 400;
            throw err;
          }

          const expectedTotal = bills.reduce((sum, b) => sum + b.amountInr, 0);
          if (amountReceived !== expectedTotal) {
            const err = new Error(
              `Exact total for selected mess bills is ₹${expectedTotal.toLocaleString('en-IN')}.`
            );
            err.statusCode = 400;
            throw err;
          }

          const createdPayment = await tx.payment.create({
            data: {
              receiptNumber,
              studentId: student.id,
              paymentFor: 'MESS_DUES',
              amountInr: expectedTotal,
              mode: 'CASH',
              status: 'SUCCESS',
              cashierId: cashier.id,
              paidAt: now,
            },
          });

          await tx.messBill.updateMany({
            where: { id: { in: bills.map((b) => b.id) } },
            data: { status: 'PAID', paymentId: createdPayment.id },
          });

          return createdPayment;
        }
      });

      await logAudit({
        actorUserId: req.user.id,
        actorRole: 'CASHIER',
        actorName: cashier.fullName,
        action: 'CASH_PAYMENT_RECORDED',
        entityType: 'Payment',
        entityId: payment.id,
        details: {
          receiptNumber: payment.receiptNumber,
          studentId,
          paymentFor,
          amountInr: payment.amountInr,
        },
        ipAddress: req.ip,
      });

      res.status(201).json({
        message: 'Cash payment recorded and official receipt generated!',
        payment,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
