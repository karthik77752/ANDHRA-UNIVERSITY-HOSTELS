import express from 'express';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { resolveAssignedBlock } from '../services/blockAssignmentService.js';
import {
  acquireRoomLock,
  getActiveLockForStudent,
  releaseRoomLock,
  expireStaleLocks,
} from '../services/roomLockService.js';
import { logAudit } from '../services/auditService.js';
import { sortRoomsNaturally } from '../utils/sortRooms.js';

const router = express.Router();

router.use(requireAuth, requireRole('STUDENT'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const student = req.user.student;
    const [{ block, matchedRule }, allocation, activeLock, pendingMessBills, roomPayments] =
      await Promise.all([
        resolveAssignedBlock(student),
        prisma.roomAllocation.findUnique({
          where: { studentId: student.id },
          include: {
            room: { include: { block: true } },
            payment: true,
          },
        }),
        getActiveLockForStudent(student.id),
        prisma.messBill.findMany({
          where: { studentId: student.id, status: 'PENDING' },
          orderBy: { dueDate: 'asc' },
        }),
        prisma.payment.findMany({
          where: { studentId: student.id, status: 'SUCCESS' },
          orderBy: { paidAt: 'desc' },
          take: 5,
        }),
      ]);

    const pendingMessTotal = pendingMessBills.reduce((acc, b) => acc + b.amountInr, 0);

    res.json({
      student,
      assignedBlock: block,
      matchedRuleSummary: matchedRule
        ? `Rule #${matchedRule.priority}`
        : 'Default block assignment',
      allocation,
      activeLock,
      pendingMessCount: pendingMessBills.length,
      pendingMessTotal,
      recentPayments: roomPayments,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/block-rooms', async (req, res, next) => {
  try {
    const student = req.user.student;
    await expireStaleLocks();

    const [{ block }, allocation, activeLock] = await Promise.all([
      resolveAssignedBlock(student),
      prisma.roomAllocation.findUnique({
        where: { studentId: student.id },
        include: {
          room: { include: { block: true } },
          payment: true,
        },
      }),
      getActiveLockForStudent(student.id),
    ]);

    if (!block) {
      return res.json({
        assignedBlock: null,
        allocation,
        activeLock,
        rooms: [],
      });
    }

    const now = new Date();
    const rooms = await prisma.room.findMany({
      where: { blockId: block.id, isActive: true },
      orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      include: {
        locks: {
          where: {
            status: 'ACTIVE',
            expiresAt: { gt: now },
          },
          select: { id: true, studentId: true, expiresAt: true },
        },
      },
    });

    const formattedRooms = sortRoomsNaturally(rooms).map((room) => {
      let amenities = [];
      try {
        amenities = JSON.parse(room.amenities || '[]');
      } catch {
        amenities = [];
      }
      const activeLocksCount = room.locks.length;
      const lockedByMe = room.locks.some((l) => l.studentId === student.id);
      const effectiveOccupancy = room.currentOccupancy + activeLocksCount;
      const isAvailable = effectiveOccupancy < room.capacity;

      return {
        id: room.id,
        roomNumber: room.roomNumber,
        floor: room.floor,
        capacity: room.capacity,
        currentOccupancy: room.currentOccupancy,
        activeLocksCount,
        effectiveOccupancy,
        isAvailable,
        lockedByMe,
        isMyAllocatedRoom: allocation?.roomId === room.id,
        amenities,
      };
    });

    res.json({
      assignedBlock: block,
      allocation,
      activeLock,
      rooms: formattedRooms,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/rooms/:roomId/lock', async (req, res, next) => {
  try {
    const student = req.user.student;
    const { block } = await resolveAssignedBlock(student);
    if (!block) {
      return res.status(400).json({ error: 'No hostel block could be matched for your profile. Please contact the office.' });
    }

    const lock = await acquireRoomLock({
      studentId: student.id,
      roomId: req.params.roomId,
      expectedBlockId: block.id,
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'STUDENT',
      actorName: student.fullName,
      action: 'ROOM_LOCKED',
      entityType: 'RoomLock',
      entityId: lock.id,
      details: { roomNumber: lock.room.roomNumber, blockCode: lock.room.block.code },
      ipAddress: req.ip,
    });

    res.status(201).json({
      message: `Room ${lock.room.roomNumber} is reserved for you for 10 minutes while you complete payment.`,
      lock,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/rooms/lock/release', async (req, res, next) => {
  try {
    const count = await releaseRoomLock({
      studentId: req.user.student.id,
      lockId: req.body?.lockId || null,
    });
    res.json({ message: 'Room reservation released.', released: count });
  } catch (err) {
    next(err);
  }
});

router.get('/mess-dues', async (req, res, next) => {
  try {
    const bills = await prisma.messBill.findMany({
      where: { studentId: req.user.student.id },
      include: { payment: true },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
    });

    const pending = bills.filter((b) => b.status === 'PENDING');
    const paid = bills.filter((b) => b.status === 'PAID');

    res.json({ pending, paid });
  } catch (err) {
    next(err);
  }
});

router.get('/payments', async (req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { studentId: req.user.student.id, status: 'SUCCESS' },
      include: {
        allocation: { include: { room: { include: { block: true } } } },
        messBills: true,
      },
      orderBy: { paidAt: 'desc' },
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

export default router;
