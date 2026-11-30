import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import ExcelJS from 'exceljs';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { logAudit } from '../services/auditService.js';
import { sortRoomsNaturally } from '../utils/sortRooms.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(requireAuth, requireRole('ADMIN'));

// --- Change Admin Password ---
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Please enter your current password.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters long.').max(100),
});

router.post(
  '/change-password',
  validateBody(changePasswordSchema),
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.validated;
      const valid = await bcrypt.compare(currentPassword, req.user.passwordHash);
      if (!valid) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
      if (currentPassword === newPassword) {
        return res.status(400).json({ error: 'Please choose a new password different from the current one.' });
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({
        where: { id: req.user.id },
        data: { passwordHash, mustChangePassword: false },
      });

      await logAudit({
        actorUserId: req.user.id,
        actorRole: 'ADMIN',
        actorName: req.user.username,
        action: 'ADMIN_PASSWORD_CHANGED',
        entityType: 'User',
        entityId: req.user.id,
        ipAddress: req.ip,
      });

      res.json({ message: 'Admin password updated successfully.' });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/overview', async (req, res, next) => {
  try {
    const [students, employees, blocks, rooms, blockRules, auditCount] = await Promise.all([
      prisma.student.count(),
      prisma.employee.count(),
      prisma.block.count(),
      prisma.room.count(),
      prisma.blockRule.count(),
      prisma.auditLog.count(),
    ]);
    res.json({
      overview: { students, employees, blocks, rooms, blockRules, auditCount },
    });
  } catch (err) {
    next(err);
  }
});

// --- Employees ---
router.get('/employees', async (req, res, next) => {
  try {
    const employees = await prisma.employee.findMany({
      include: { user: { select: { id: true, isActive: true, username: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ employees });
  } catch (err) {
    next(err);
  }
});

const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2),
  employeeCode: z.string().trim().min(2).transform((v) => v.toUpperCase()),
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  mobileNumber: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number.'),
  subRole: z.enum(['HOSTEL_MANAGER', 'CASHIER']),
  password: z.string().min(6),
});

router.post('/employees', validateBody(createEmployeeSchema), async (req, res, next) => {
  try {
    const d = req.validated;
    const passwordHash = await bcrypt.hash(d.password, 10);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: d.employeeCode,
          email: d.email,
          passwordHash,
          role: d.subRole,
          isActive: true,
        },
      });
      const employee = await tx.employee.create({
        data: {
          userId: user.id,
          employeeCode: d.employeeCode,
          fullName: d.fullName,
          email: d.email,
          mobileNumber: d.mobileNumber,
          subRole: d.subRole,
          createdByAdminId: req.user.id,
        },
        include: { user: { select: { id: true, isActive: true, username: true } } },
      });
      return employee;
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: 'EMPLOYEE_CREATED',
      entityType: 'Employee',
      entityId: created.id,
      details: { employeeCode: created.employeeCode, subRole: created.subRole },
      ipAddress: req.ip,
    });

    res.status(201).json({ employee: created, message: 'Employee account created.' });
  } catch (err) {
    next(err);
  }
});

router.patch('/employees/:id/status', async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const employee = await prisma.employee.findUnique({ where: { id: req.params.id } });
    if (!employee) return res.status(404).json({ error: 'Employee not found.' });

    await prisma.user.update({
      where: { id: employee.userId },
      data: { isActive: Boolean(isActive) },
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: isActive ? 'EMPLOYEE_ENABLED' : 'EMPLOYEE_DISABLED',
      entityType: 'Employee',
      entityId: employee.id,
      details: { employeeCode: employee.employeeCode },
      ipAddress: req.ip,
    });

    res.json({ message: `Employee account ${isActive ? 'enabled' : 'disabled'}.` });
  } catch (err) {
    next(err);
  }
});

// --- Blocks & Rooms ---
router.get('/blocks', async (req, res, next) => {
  try {
    const blocks = await prisma.block.findMany({
      include: { _count: { select: { rooms: true } } },
      orderBy: { code: 'asc' },
    });
    res.json({ blocks });
  } catch (err) {
    next(err);
  }
});

const blockSchema = z.object({
  code: z.string().trim().min(2).transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2),
  genderAllowed: z.enum(['MALE', 'FEMALE', 'ANY']),
  totalFloors: z.number().int().min(1).max(20),
  isActive: z.boolean().optional(),
});

router.post('/blocks', validateBody(blockSchema), async (req, res, next) => {
  try {
    const block = await prisma.block.create({ data: req.validated });
    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: 'BLOCK_CREATED',
      entityType: 'Block',
      entityId: block.id,
      details: block,
      ipAddress: req.ip,
    });
    res.status(201).json({ block });
  } catch (err) {
    next(err);
  }
});

router.patch('/blocks/:id', async (req, res, next) => {
  try {
    const { name, genderAllowed, totalFloors, isActive } = req.body;
    const block = await prisma.block.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(genderAllowed !== undefined ? { genderAllowed } : {}),
        ...(totalFloors !== undefined ? { totalFloors: Number(totalFloors) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
      },
    });
    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: 'BLOCK_UPDATED',
      entityType: 'Block',
      entityId: block.id,
      details: { name: block.name, code: block.code },
      ipAddress: req.ip,
    });
    res.json({ block });
  } catch (err) {
    next(err);
  }
});

router.get('/rooms', async (req, res, next) => {
  try {
    const { blockId } = req.query;
    const rooms = await prisma.room.findMany({
      where: blockId ? { blockId: String(blockId) } : {},
      include: { block: true },
      orderBy: [{ block: { code: 'asc' } }, { floor: 'asc' }, { roomNumber: 'asc' }],
    });
    res.json({ rooms: sortRoomsNaturally(rooms) });
  } catch (err) {
    next(err);
  }
});

const roomSchema = z.object({
  blockId: z.string().min(1),
  roomNumber: z.string().trim().min(1),
  floor: z.number().int().min(0).max(20),
  capacity: z.number().int().min(1).max(10),
  amenities: z.array(z.string()).default([]),
  isActive: z.boolean().optional(),
});

router.post('/rooms', validateBody(roomSchema), async (req, res, next) => {
  try {
    const d = req.validated;
    const room = await prisma.room.create({
      data: {
        blockId: d.blockId,
        roomNumber: d.roomNumber,
        floor: d.floor,
        capacity: d.capacity,
        amenities: JSON.stringify(d.amenities),
        isActive: d.isActive ?? true,
      },
      include: { block: true },
    });
    res.status(201).json({ room });
  } catch (err) {
    next(err);
  }
});

router.patch('/rooms/:id', async (req, res, next) => {
  try {
    const { roomNumber, floor, capacity, amenities, isActive } = req.body;
    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: {
        ...(roomNumber !== undefined ? { roomNumber: String(roomNumber).trim() } : {}),
        ...(floor !== undefined ? { floor: Number(floor) } : {}),
        ...(capacity !== undefined ? { capacity: Number(capacity) } : {}),
        ...(amenities !== undefined ? { amenities: JSON.stringify(amenities) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
      },
      include: { block: true },
    });
    res.json({ room });
  } catch (err) {
    next(err);
  }
});

router.post('/rooms/import', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please upload a CSV or Excel file.' });

    const workbook = new ExcelJS.Workbook();
    if (req.file.originalname.toLowerCase().endsWith('.csv')) {
      const { Readable } = await import('stream');
      await workbook.csv.read(Readable.from(req.file.buffer));
    } else {
      await workbook.xlsx.load(req.file.buffer);
    }

    const sheet = workbook.worksheets[0];
    if (!sheet) return res.status(400).json({ error: 'Uploaded file is empty.' });

    const blocks = await prisma.block.findMany();
    const blockByCode = new Map(blocks.map((b) => [b.code.toUpperCase(), b]));

    const header = sheet.getRow(1);
    const cols = {};
    header.eachCell((cell, idx) => {
      const t = String(cell.value || '').toLowerCase();
      if (t.includes('block')) cols.block = idx;
      else if (t.includes('room')) cols.roomNumber = idx;
      else if (t.includes('floor')) cols.floor = idx;
      else if (t.includes('capacity')) cols.capacity = idx;
      else if (t.includes('amenit')) cols.amenities = idx;
    });

    if (!cols.block || !cols.roomNumber || !cols.floor) {
      return res.status(400).json({
        error: 'CSV must have columns: Block Code, Room Number, Floor, Capacity, Amenities.',
      });
    }

    let imported = 0;
    const errors = [];

    for (let r = 2; r <= sheet.rowCount; r++) {
      const row = sheet.getRow(r);
      const blockCode = String(row.getCell(cols.block).value || '').trim().toUpperCase();
      const roomNumber = String(row.getCell(cols.roomNumber).value || '').trim();
      const floor = Number(row.getCell(cols.floor).value);
      const capacity = cols.capacity ? Number(row.getCell(cols.capacity).value || 2) : 2;
      const amenitiesRaw = cols.amenities ? String(row.getCell(cols.amenities).value || '') : '';

      if (!blockCode && !roomNumber) continue;
      const block = blockByCode.get(blockCode);
      if (!block) {
        errors.push(`Row ${r}: Unknown block code "${blockCode}"`);
        continue;
      }
      if (!roomNumber || !Number.isInteger(floor)) {
        errors.push(`Row ${r}: Invalid room number or floor`);
        continue;
      }

      const amenities = amenitiesRaw
        .split(/[;|,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      await prisma.room.upsert({
        where: { blockId_roomNumber: { blockId: block.id, roomNumber } },
        update: {
          floor,
          capacity: Number.isInteger(capacity) && capacity > 0 ? capacity : 2,
          amenities: JSON.stringify(amenities),
        },
        create: {
          blockId: block.id,
          roomNumber,
          floor,
          capacity: Number.isInteger(capacity) && capacity > 0 ? capacity : 2,
          amenities: JSON.stringify(amenities),
        },
      });
      imported += 1;
    }

    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: 'ROOMS_BULK_IMPORTED',
      entityType: 'Room',
      details: { imported, errorCount: errors.length },
      ipAddress: req.ip,
    });

    res.json({ message: `Imported ${imported} room(s).`, imported, errors });
  } catch (err) {
    next(err);
  }
});

// --- Block Rules ---
router.get('/block-rules', async (req, res, next) => {
  try {
    const rules = await prisma.blockRule.findMany({
      include: { targetBlock: true, branch: true, degree: true },
      orderBy: { priority: 'asc' },
    });
    res.json({ rules });
  } catch (err) {
    next(err);
  }
});

const blockRuleSchema = z.object({
  priority: z.number().int().min(1),
  gender: z.enum(['MALE', 'FEMALE']),
  degreeId: z.string().nullable().optional(),
  branchId: z.string().nullable().optional(),
  yearOfStudy: z.string().nullable().optional(),
  targetBlockId: z.string().min(1),
  isActive: z.boolean().optional(),
});

router.post('/block-rules', validateBody(blockRuleSchema), async (req, res, next) => {
  try {
    const d = req.validated;
    const rule = await prisma.blockRule.create({
      data: {
        priority: d.priority,
        gender: d.gender,
        degreeId: d.degreeId || null,
        branchId: d.branchId || null,
        yearOfStudy: d.yearOfStudy || null,
        targetBlockId: d.targetBlockId,
        isActive: d.isActive ?? true,
      },
      include: { targetBlock: true, branch: true, degree: true },
    });
    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: 'BLOCK_RULE_CREATED',
      entityType: 'BlockRule',
      entityId: rule.id,
      details: { priority: rule.priority, gender: rule.gender, targetBlock: rule.targetBlock.code },
      ipAddress: req.ip,
    });
    res.status(201).json({ rule });
  } catch (err) {
    next(err);
  }
});

router.patch('/block-rules/:id', async (req, res, next) => {
  try {
    const d = req.body;
    const rule = await prisma.blockRule.update({
      where: { id: req.params.id },
      data: {
        ...(d.priority !== undefined ? { priority: Number(d.priority) } : {}),
        ...(d.gender !== undefined ? { gender: d.gender } : {}),
        ...(d.degreeId !== undefined ? { degreeId: d.degreeId || null } : {}),
        ...(d.branchId !== undefined ? { branchId: d.branchId || null } : {}),
        ...(d.yearOfStudy !== undefined ? { yearOfStudy: d.yearOfStudy || null } : {}),
        ...(d.targetBlockId !== undefined ? { targetBlockId: d.targetBlockId } : {}),
        ...(d.isActive !== undefined ? { isActive: Boolean(d.isActive) } : {}),
      },
      include: { targetBlock: true, branch: true, degree: true },
    });
    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: 'BLOCK_RULE_UPDATED',
      entityType: 'BlockRule',
      entityId: rule.id,
      ipAddress: req.ip,
    });
    res.json({ rule });
  } catch (err) {
    next(err);
  }
});

router.delete('/block-rules/:id', async (req, res, next) => {
  try {
    await prisma.blockRule.delete({ where: { id: req.params.id } });
    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: 'BLOCK_RULE_DELETED',
      entityType: 'BlockRule',
      entityId: req.params.id,
      ipAddress: req.ip,
    });
    res.json({ message: 'Rule deleted.' });
  } catch (err) {
    next(err);
  }
});

// --- Academic Lists & Fee Settings ---
router.get('/academics', async (req, res, next) => {
  try {
    const [colleges, branches, degrees, feeSettings] = await Promise.all([
      prisma.college.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
      prisma.branch.findMany({ orderBy: { name: 'asc' } }),
      prisma.degree.findMany({ orderBy: { name: 'asc' } }),
      prisma.feeSetting.findMany({ orderBy: { amountInr: 'asc' } }),
    ]);
    res.json({ colleges, branches, degrees, feeSettings });
  } catch (err) {
    next(err);
  }
});

router.post('/colleges', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'College name is required.' });
    const college = await prisma.college.create({
      data: { name, sortOrder: Number(req.body.sortOrder || 10) },
    });
    res.status(201).json({ college });
  } catch (err) {
    next(err);
  }
});

router.patch('/colleges/:id', async (req, res, next) => {
  try {
    const college = await prisma.college.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.name !== undefined ? { name: String(req.body.name).trim() } : {}),
        ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
      },
    });
    res.json({ college });
  } catch (err) {
    next(err);
  }
});

router.post('/branches', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Branch name is required.' });
    const branch = await prisma.branch.create({
      data: {
        name,
        code: req.body.code ? String(req.body.code).trim().toUpperCase() : null,
        isItcaTier: Boolean(req.body.isItcaTier),
      },
    });
    res.status(201).json({ branch });
  } catch (err) {
    next(err);
  }
});

router.patch('/branches/:id', async (req, res, next) => {
  try {
    const branch = await prisma.branch.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.name !== undefined ? { name: String(req.body.name).trim() } : {}),
        ...(req.body.code !== undefined ? { code: String(req.body.code).trim().toUpperCase() } : {}),
        ...(req.body.isItcaTier !== undefined ? { isItcaTier: Boolean(req.body.isItcaTier) } : {}),
        ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
      },
    });
    res.json({ branch });
  } catch (err) {
    next(err);
  }
});

router.post('/degrees', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Degree name is required.' });
    const degree = await prisma.degree.create({ data: { name } });
    res.status(201).json({ degree });
  } catch (err) {
    next(err);
  }
});

router.patch('/degrees/:id', async (req, res, next) => {
  try {
    const degree = await prisma.degree.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.name !== undefined ? { name: String(req.body.name).trim() } : {}),
        ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
      },
    });
    res.json({ degree });
  } catch (err) {
    next(err);
  }
});

router.patch('/fee-settings/:id', async (req, res, next) => {
  try {
    const amountInr = Number(req.body.amountInr);
    if (!Number.isInteger(amountInr) || amountInr <= 0) {
      return res.status(400).json({ error: 'Fee amount must be a positive whole number.' });
    }
    const fee = await prisma.feeSetting.update({
      where: { id: req.params.id },
      data: {
        amountInr,
        ...(req.body.label !== undefined ? { label: String(req.body.label).trim() } : {}),
      },
    });
    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      actorName: req.user.username,
      action: 'FEE_SETTING_UPDATED',
      entityType: 'FeeSetting',
      entityId: fee.id,
      details: { key: fee.key, amountInr: fee.amountInr },
      ipAddress: req.ip,
    });
    res.json({ fee });
  } catch (err) {
    next(err);
  }
});

// --- Audit Logs ---
router.get('/audit-logs', async (req, res, next) => {
  try {
    const { action, role, search } = req.query;
    const logs = await prisma.auditLog.findMany({
      where: {
        ...(action ? { action: String(action) } : {}),
        ...(role ? { actorRole: String(role) } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    const filtered = search
      ? logs.filter((l) => {
          const q = String(search).toLowerCase();
          return (
            l.actorName.toLowerCase().includes(q) ||
            l.action.toLowerCase().includes(q) ||
            (l.details || '').toLowerCase().includes(q)
          );
        })
      : logs;

    res.json({ logs: filtered });
  } catch (err) {
    next(err);
  }
});

export default router;
