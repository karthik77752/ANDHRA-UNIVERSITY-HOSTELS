import { prisma as defaultPrisma } from '../config/prisma.js';
import { env } from '../config/env.js';

export class RoomLockError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function expireStaleLocks(prismaClient = defaultPrisma, now = new Date()) {
  await prismaClient.roomLock.updateMany({
    where: {
      status: 'ACTIVE',
      expiresAt: { lte: now },
    },
    data: { status: 'EXPIRED' },
  });
}

export async function getActiveLockForStudent(studentId, prismaClient = defaultPrisma, now = new Date()) {
  await expireStaleLocks(prismaClient, now);
  return prismaClient.roomLock.findFirst({
    where: {
      studentId,
      status: 'ACTIVE',
      expiresAt: { gt: now },
    },
    include: {
      room: {
        include: { block: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function acquireRoomLock({
  studentId,
  roomId,
  expectedBlockId = null,
  lockMinutes = env.roomLockMinutes,
  prismaClient = defaultPrisma,
  now = new Date(),
}) {
  return prismaClient.$transaction(async (tx) => {
    // 1. Ensure student does not already have an active room allocation
    const existingAllocation = await tx.roomAllocation.findUnique({
      where: { studentId },
    });
    if (existingAllocation && existingAllocation.status === 'ACTIVE') {
      throw new RoomLockError('You already have an allocated hostel room.', 409);
    }

    // 2. Expire any stale locks
    await tx.roomLock.updateMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { lte: now },
      },
      data: { status: 'EXPIRED' },
    });

    // 3. Release any previous active lock held by this student (e.g., changing room selection)
    await tx.roomLock.updateMany({
      where: {
        studentId,
        status: 'ACTIVE',
      },
      data: { status: 'RELEASED' },
    });

    // 4. Fetch room & current active locks inside the transaction
    const room = await tx.room.findUnique({
      where: { id: roomId },
      include: {
        block: true,
        locks: {
          where: {
            status: 'ACTIVE',
            expiresAt: { gt: now },
          },
        },
      },
    });

    if (!room || !room.isActive || !room.block?.isActive) {
      throw new RoomLockError('Selected room is not available.', 404);
    }

    if (expectedBlockId && room.blockId !== expectedBlockId) {
      throw new RoomLockError('You can only select a room inside your assigned hostel block.', 403);
    }

    const activeLocksCount = room.locks.length;
    const effectiveOccupancy = room.currentOccupancy + activeLocksCount;

    if (effectiveOccupancy >= room.capacity) {
      throw new RoomLockError(
        'This room has just been reserved or allocated to another student. Please choose another available room.',
        409
      );
    }

    const expiresAt = new Date(now.getTime() + lockMinutes * 60 * 1000);
    const lock = await tx.roomLock.create({
      data: {
        roomId: room.id,
        studentId,
        status: 'ACTIVE',
        expiresAt,
      },
      include: {
        room: {
          include: { block: true },
        },
      },
    });

    return lock;
  });
}

export async function releaseRoomLock({ studentId, lockId = null, prismaClient = defaultPrisma }) {
  const where = {
    studentId,
    status: 'ACTIVE',
  };
  if (lockId) {
    where.id = lockId;
  }
  const result = await prismaClient.roomLock.updateMany({
    where,
    data: { status: 'RELEASED' },
  });
  return result.count;
}
