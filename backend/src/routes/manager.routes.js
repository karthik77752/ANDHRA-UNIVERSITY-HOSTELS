import express from 'express';
import multer from 'multer';
import ExcelJS from 'exceljs';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { logAudit } from '../services/auditService.js';
import { sortRoomsNaturally } from '../utils/sortRooms.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.use(requireAuth, requireRole('HOSTEL_MANAGER'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const [rooms, allocationsCount, paymentSum, pendingMessSum, blocks] = await Promise.all([
      prisma.room.findMany({ where: { isActive: true } }),
      prisma.roomAllocation.count({ where: { status: 'ACTIVE' } }),
      prisma.payment.aggregate({
        where: { status: 'SUCCESS' },
        _sum: { amountInr: true },
      }),
      prisma.messBill.aggregate({
        where: { status: 'PENDING' },
        _sum: { amountInr: true },
        _count: { id: true },
      }),
      prisma.block.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } }),
    ]);

    const totalRooms = rooms.length;
    const allocatedRooms = rooms.filter((r) => r.currentOccupancy >= r.capacity).length;
    const partiallyOrFullyAvailableRooms = rooms.filter((r) => r.currentOccupancy < r.capacity).length;
    const totalBeds = rooms.reduce((acc, r) => acc + r.capacity, 0);
    const occupiedBeds = rooms.reduce((acc, r) => acc + r.currentOccupancy, 0);

    res.json({
      stats: {
        totalRooms,
        allocatedRooms,
        availableRooms: partiallyOrFullyAvailableRooms,
        totalBeds,
        occupiedBeds,
        activeStudentAllocations: allocationsCount,
        totalCollectedInr: paymentSum._sum.amountInr || 0,
        pendingMessInr: pendingMessSum._sum.amountInr || 0,
        pendingMessCount: pendingMessSum._count.id || 0,
      },
      blocks,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/rooms', async (req, res, next) => {
  try {
    const { blockId, floor, branchId, yearOfStudy, search } = req.query;

    const rooms = await prisma.room.findMany({
      where: {
        isActive: true,
        ...(blockId ? { blockId: String(blockId) } : {}),
        ...(floor ? { floor: Number(floor) } : {}),
      },
      include: {
        block: true,
        allocations: {
          where: { status: 'ACTIVE' },
          include: {
            student: {
              include: { branch: true, degree: true, college: true },
            },
            payment: true,
          },
        },
      },
      orderBy: [{ block: { code: 'asc' } }, { floor: 'asc' }, { roomNumber: 'asc' }],
    });

    const filtered = rooms.filter((room) => {
      if (branchId) {
        const hasBranch = room.allocations.some((a) => a.student.branchId === String(branchId));
        if (!hasBranch) return false;
      }
      if (yearOfStudy) {
        const hasYear = room.allocations.some((a) => a.student.yearOfStudy === String(yearOfStudy));
        if (!hasYear) return false;
      }
      if (search) {
        const q = String(search).toLowerCase();
        const matchRoom = room.roomNumber.toLowerCase().includes(q);
        const matchStudent = room.allocations.some(
          (a) =>
            a.student.fullName.toLowerCase().includes(q) ||
            a.student.registrationNumber.toLowerCase().includes(q)
        );
        if (!matchRoom && !matchStudent) return false;
      }
      return true;
    });

    res.json({ rooms: sortRoomsNaturally(filtered) });
  } catch (err) {
    next(err);
  }
});

router.get('/students', async (req, res, next) => {
  try {
    const { search, branchId, yearOfStudy, gender } = req.query;
    const students = await prisma.student.findMany({
      where: {
        ...(branchId ? { branchId: String(branchId) } : {}),
        ...(yearOfStudy ? { yearOfStudy: String(yearOfStudy) } : {}),
        ...(gender ? { gender: String(gender) } : {}),
      },
      include: {
        college: true,
        branch: true,
        degree: true,
        allocation: {
          where: { status: 'ACTIVE' },
          include: { room: { include: { block: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const filtered = search
      ? students.filter((s) => {
          const q = String(search).toLowerCase();
          return (
            s.fullName.toLowerCase().includes(q) ||
            s.registrationNumber.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            s.mobileNumber.includes(q)
          );
        })
      : students;

    res.json({ students: filtered });
  } catch (err) {
    next(err);
  }
});

async function queryPayments(query) {
  const { from, to, mode, branchId, paymentFor } = query;
  const where = {
    status: 'SUCCESS',
    ...(mode ? { mode: String(mode) } : {}),
    ...(paymentFor ? { paymentFor: String(paymentFor) } : {}),
  };

  if (from || to) {
    where.paidAt = {};
    if (from) where.paidAt.gte = new Date(String(from));
    if (to) {
      const endDate = new Date(String(to));
      endDate.setHours(23, 59, 59, 999);
      where.paidAt.lte = endDate;
    }
  }

  const payments = await prisma.payment.findMany({
    where,
    include: {
      student: { include: { branch: true, degree: true, college: true } },
      cashier: true,
      allocation: { include: { room: { include: { block: true } } } },
      messBills: true,
    },
    orderBy: { paidAt: 'desc' },
  });

  if (branchId) {
    return payments.filter((p) => p.student.branchId === String(branchId));
  }
  return payments;
}

router.get('/payments', async (req, res, next) => {
  try {
    const payments = await queryPayments(req.query);
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.get('/payments/export', async (req, res, next) => {
  try {
    const payments = await queryPayments(req.query);
    const format = req.query.format === 'csv' ? 'csv' : 'xlsx';

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Hostel Payments');

    sheet.columns = [
      { header: 'Receipt Number', key: 'receiptNumber', width: 22 },
      { header: 'Date', key: 'paidAt', width: 22 },
      { header: 'Registration No', key: 'regNo', width: 18 },
      { header: 'Student Name', key: 'studentName', width: 24 },
      { header: 'Branch', key: 'branch', width: 24 },
      { header: 'Purpose', key: 'paymentFor', width: 14 },
      { header: 'Mode', key: 'mode', width: 10 },
      { header: 'Amount (INR)', key: 'amountInr', width: 14 },
      { header: 'Gateway / Cashier Ref', key: 'ref', width: 26 },
    ];

    for (const p of payments) {
      sheet.addRow({
        receiptNumber: p.receiptNumber,
        paidAt: p.paidAt ? new Date(p.paidAt).toLocaleString('en-IN') : '',
        regNo: p.student.registrationNumber,
        studentName: p.student.fullName,
        branch: p.student.branch?.name || '',
        paymentFor: p.paymentFor,
        mode: p.mode,
        amountInr: p.amountInr,
        ref: p.gatewayPaymentId || (p.cashier ? `Cashier: ${p.cashier.employeeCode}` : ''),
      });
    }

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="au-hostels-payments.csv"');
      await workbook.csv.write(res);
    } else {
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="au-hostels-payments.xlsx"');
      await workbook.xlsx.write(res);
    }
    res.end();
  } catch (err) {
    next(err);
  }
});

router.get('/mess-clearance', async (req, res, next) => {
  try {
    const { month, status } = req.query;
    const bills = await prisma.messBill.findMany({
      where: {
        ...(month ? { month: String(month) } : {}),
        ...(status ? { status: String(status) } : {}),
      },
      include: {
        student: {
          include: {
            branch: true,
            allocation: { include: { room: { include: { block: true } } } },
          },
        },
        payment: true,
      },
      orderBy: [{ month: 'desc' }, { status: 'asc' }],
    });

    const distinctMonths = await prisma.messBill.findMany({
      select: { month: true },
      distinct: ['month'],
      orderBy: { month: 'desc' },
    });

    res.json({
      bills,
      months: distinctMonths.map((m) => m.month),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/mess-bills/template', async (req, res, next) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Mess Bills Template');
    sheet.columns = [
      { header: 'Registration Number', key: 'regNo', width: 24 },
      { header: 'Month', key: 'month', width: 16 },
      { header: 'Amount', key: 'amount', width: 14 },
      { header: 'Due Date', key: 'dueDate', width: 16 },
    ];
    sheet.addRow({
      regNo: 'AU2026CS001',
      month: '2026-12',
      amount: 3450,
      dueDate: '2026-12-10',
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="mess-bills-template.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

function cellText(val) {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === 'object' && val.text) return String(val.text).trim();
  return String(val).trim();
}

router.post('/mess-bills/preview', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an Excel (.xlsx) or CSV (.csv) file.' });
    }

    const workbook = new ExcelJS.Workbook();
    const isCsv = req.file.originalname.toLowerCase().endsWith('.csv');

    if (isCsv) {
      const { Readable } = await import('stream');
      await workbook.csv.read(Readable.from(req.file.buffer));
    } else {
      await workbook.xlsx.load(req.file.buffer);
    }

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return res.status(400).json({ error: 'The uploaded file appears to be empty.' });
    }

    const headerRow = sheet.getRow(1);
    const colMap = {};
    headerRow.eachCell((cell, colNumber) => {
      const label = cellText(cell.value).toLowerCase();
      if (label.includes('registration')) colMap.regNo = colNumber;
      else if (label.includes('month')) colMap.month = colNumber;
      else if (label.includes('amount')) colMap.amount = colNumber;
      else if (label.includes('due')) colMap.dueDate = colNumber;
    });

    if (!colMap.regNo || !colMap.month || !colMap.amount || !colMap.dueDate) {
      return res.status(400).json({
        error:
          'Missing required columns. Expected headers: Registration Number, Month, Amount, Due Date.',
      });
    }

    const students = await prisma.student.findMany({
      select: { id: true, registrationNumber: true, fullName: true },
    });
    const studentMap = new Map(students.map((s) => [s.registrationNumber.toUpperCase(), s]));

    const rows = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const regNo = cellText(row.getCell(colMap.regNo).value).toUpperCase();
      const month = cellText(row.getCell(colMap.month).value);
      const amountRaw = cellText(row.getCell(colMap.amount).value);
      const dueDateRaw = cellText(row.getCell(colMap.dueDate).value);

      if (!regNo && !month && !amountRaw && !dueDateRaw) return;

      const errors = [];
      const student = studentMap.get(regNo);
      if (!regNo) errors.push('Registration Number is missing');
      else if (!student) errors.push(`Unknown Registration Number: ${regNo}`);

      if (!month) errors.push('Month is required');

      const amount = Number(amountRaw);
      if (!Number.isFinite(amount) || amount <= 0 || !Number.isInteger(amount)) {
        errors.push(`Invalid amount "${amountRaw}" (must be a positive whole number)`);
      }

      const parsedDate = new Date(dueDateRaw);
      if (!dueDateRaw || Number.isNaN(parsedDate.getTime())) {
        errors.push(`Invalid due date "${dueDateRaw}" (use YYYY-MM-DD)`);
      }

      rows.push({
        rowNumber,
        registrationNumber: regNo,
        studentName: student?.fullName || null,
        studentId: student?.id || null,
        month,
        amountInr: Number.isFinite(amount) ? Math.round(amount) : 0,
        dueDate: !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString().slice(0, 10) : dueDateRaw,
        valid: errors.length === 0,
        errors,
      });
    });

    const validRows = rows.filter((r) => r.valid);
    const errorRows = rows.filter((r) => !r.valid);

    res.json({
      totalRows: rows.length,
      validCount: validRows.length,
      errorCount: errorRows.length,
      rows,
    });
  } catch (err) {
    next(err);
  }
});

const importMessBillsSchema = z.object({
  rows: z.array(
    z.object({
      studentId: z.string().min(1),
      month: z.string().min(1),
      amountInr: z.number().int().positive(),
      dueDate: z.string().min(1),
    })
  ),
});

router.post(
  '/mess-bills/import',
  validateBody(importMessBillsSchema),
  async (req, res, next) => {
    try {
      const { rows } = req.validated;
      const managerId = req.user.employee?.id || null;
      let imported = 0;
      let skippedPaid = 0;

      for (const item of rows) {
        const existing = await prisma.messBill.findUnique({
          where: {
            studentId_month: {
              studentId: item.studentId,
              month: item.month,
            },
          },
        });

        if (existing && existing.status === 'PAID') {
          skippedPaid += 1;
          continue;
        }

        if (existing) {
          await prisma.messBill.update({
            where: { id: existing.id },
            data: {
              amountInr: item.amountInr,
              dueDate: new Date(item.dueDate),
              uploadedByEmployeeId: managerId,
            },
          });
        } else {
          await prisma.messBill.create({
            data: {
              studentId: item.studentId,
              month: item.month,
              amountInr: item.amountInr,
              dueDate: new Date(item.dueDate),
              status: 'PENDING',
              uploadedByEmployeeId: managerId,
            },
          });
        }
        imported += 1;
      }

      await logAudit({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        actorName: req.user.employee?.fullName || 'Hostel Manager',
        action: 'MESS_BILLS_IMPORTED',
        entityType: 'MessBill',
        details: { imported, skippedPaid },
        ipAddress: req.ip,
      });

      res.json({
        message: `Imported ${imported} mess bill(s).${skippedPaid ? ` (${skippedPaid} already-paid bill(s) skipped)` : ''}`,
        imported,
        skippedPaid,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
