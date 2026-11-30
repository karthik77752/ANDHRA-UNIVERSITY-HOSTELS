import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import {
  acquireRoomLock,
  releaseRoomLock,
  expireStaleLocks,
  RoomLockError,
} from '../src/services/roomLockService.js';

const testDbPath = path.resolve('tests/test-room-lock.db');
const testDbUrl = `file:${testDbPath.replace(/\\/g, '/')}`;

let prisma;
let seedCtx = {};

test.before(async () => {
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

  execSync('npx prisma db push --skip-generate', {
    env: { ...process.env, DATABASE_URL: testDbUrl },
    stdio: 'ignore',
  });

  prisma = new PrismaClient({
    datasources: { db: { url: testDbUrl } },
  });

  const college = await prisma.college.create({ data: { name: 'TEST COLLEGE' } });
  const branch = await prisma.branch.create({ data: { name: 'CSE' } });
  const degree = await prisma.degree.create({ data: { name: 'B.Tech' } });

  const blockA = await prisma.block.create({
    data: { code: 'TEST-B1', name: 'Test Block 1', genderAllowed: 'MALE', totalFloors: 2 },
  });
  const blockB = await prisma.block.create({
    data: { code: 'TEST-B2', name: 'Test Block 2', genderAllowed: 'MALE', totalFloors: 2 },
  });

  // Single-bed room for strict concurrency test
  const room1 = await prisma.room.create({
    data: { blockId: blockA.id, roomNumber: '101', floor: 1, capacity: 1, currentOccupancy: 0 },
  });
  // Two-bed room for second selection test
  const room2 = await prisma.room.create({
    data: { blockId: blockA.id, roomNumber: '102', floor: 1, capacity: 2, currentOccupancy: 0 },
  });
  // Room in wrong block
  const wrongBlockRoom = await prisma.room.create({
    data: { blockId: blockB.id, roomNumber: '201', floor: 2, capacity: 2, currentOccupancy: 0 },
  });

  const makeStudent = async (reg, email) => {
    const u = await prisma.user.create({
      data: { username: reg, email, passwordHash: 'hash', role: 'STUDENT' },
    });
    return prisma.student.create({
      data: {
        userId: u.id,
        fullName: reg,
        registrationNumber: reg,
        collegeId: college.id,
        mobileNumber: '9000000000',
        email,
        branchId: branch.id,
        gender: 'MALE',
        yearOfStudy: '1',
        degreeId: degree.id,
      },
    });
  };

  const s1 = await makeStudent('REG001', 's1@test.edu');
  const s2 = await makeStudent('REG002', 's2@test.edu');
  const s3 = await makeStudent('REG003', 's3@test.edu');

  seedCtx = { blockA, blockB, room1, room2, wrongBlockRoom, s1, s2, s3 };
});

test.after(async () => {
  await prisma?.$disconnect();
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
});

test('prevents a second student from locking a full capacity-1 room concurrently', async () => {
  const lock1 = await acquireRoomLock({
    studentId: seedCtx.s1.id,
    roomId: seedCtx.room1.id,
    expectedBlockId: seedCtx.blockA.id,
    lockMinutes: 10,
    prismaClient: prisma,
  });
  assert.equal(lock1.status, 'ACTIVE');

  await assert.rejects(
    () =>
      acquireRoomLock({
        studentId: seedCtx.s2.id,
        roomId: seedCtx.room1.id,
        expectedBlockId: seedCtx.blockA.id,
        lockMinutes: 10,
        prismaClient: prisma,
      }),
    (err) => err instanceof RoomLockError && err.statusCode === 409
  );
});

test('releases previous lock when same student picks a different room', async () => {
  const lock2 = await acquireRoomLock({
    studentId: seedCtx.s1.id,
    roomId: seedCtx.room2.id,
    expectedBlockId: seedCtx.blockA.id,
    lockMinutes: 10,
    prismaClient: prisma,
  });
  assert.equal(lock2.roomId, seedCtx.room2.id);

  // Now s2 should be able to lock room1 because s1 released it
  const s2LockOnRoom1 = await acquireRoomLock({
    studentId: seedCtx.s2.id,
    roomId: seedCtx.room1.id,
    expectedBlockId: seedCtx.blockA.id,
    lockMinutes: 10,
    prismaClient: prisma,
  });
  assert.equal(s2LockOnRoom1.roomId, seedCtx.room1.id);

  await releaseRoomLock({ studentId: seedCtx.s1.id, prismaClient: prisma });
  await releaseRoomLock({ studentId: seedCtx.s2.id, prismaClient: prisma });
});

test('rejects locking a room outside the student assigned block', async () => {
  await assert.rejects(
    () =>
      acquireRoomLock({
        studentId: seedCtx.s3.id,
        roomId: seedCtx.wrongBlockRoom.id,
        expectedBlockId: seedCtx.blockA.id,
        lockMinutes: 10,
        prismaClient: prisma,
      }),
    (err) => err instanceof RoomLockError && err.statusCode === 403
  );
});

test('expired locks are automatically cleared so another student can reserve the room', async () => {
  const pastTime = new Date(Date.now() - 20 * 60 * 1000);
  await acquireRoomLock({
    studentId: seedCtx.s1.id,
    roomId: seedCtx.room1.id,
    expectedBlockId: seedCtx.blockA.id,
    lockMinutes: 10,
    prismaClient: prisma,
    now: pastTime,
  });

  await expireStaleLocks(prisma, new Date());

  const newLock = await acquireRoomLock({
    studentId: seedCtx.s3.id,
    roomId: seedCtx.room1.id,
    expectedBlockId: seedCtx.blockA.id,
    lockMinutes: 10,
    prismaClient: prisma,
  });
  assert.equal(newLock.studentId, seedCtx.s3.id);
});
