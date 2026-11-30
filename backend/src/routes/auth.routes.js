import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { validateBody } from '../middleware/validate.js';
import { authLimiter, adminAuthLimiter } from '../middleware/rateLimit.js';
import { issueCsrfToken } from '../middleware/csrf.js';
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
  requireAuth,
} from '../middleware/auth.js';
import {
  studentRegistrationSchema,
  createStudentAccount,
} from '../services/studentRegistrationService.js';
import { resolveAssignedBlock } from '../services/blockAssignmentService.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    student: user.student || null,
    employee: user.employee || null,
  };
}

router.get('/csrf-token', (req, res) => {
  const csrfToken = issueCsrfToken(res);
  res.json({ csrfToken });
});

router.get('/me', async (req, res) => {
  // Soft check without erroring so frontend can bootstrap auth state cleanly
  const token = req.cookies?.au_token;
  if (!token) {
    return res.json({ user: null });
  }
  try {
    const jwt = await import('jsonwebtoken');
    const { env } = await import('../config/env.js');
    const decoded = jwt.default.verify(token, env.jwtSecret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        student: { include: { college: true, branch: true, degree: true } },
        employee: true,
      },
    });
    if (!user || !user.isActive) {
      clearAuthCookie(res);
      return res.json({ user: null });
    }
    return res.json({ user: serializeUser(user) });
  } catch {
    clearAuthCookie(res);
    return res.json({ user: null });
  }
});

router.post(
  '/student/register',
  authLimiter,
  validateBody(studentRegistrationSchema),
  async (req, res, next) => {
    try {
      const { user, student } = await createStudentAccount(req.validated);
      const { block } = await resolveAssignedBlock(student);

      await logAudit({
        actorUserId: user.id,
        actorRole: 'STUDENT',
        actorName: student.fullName,
        action: 'STUDENT_REGISTERED',
        entityType: 'Student',
        entityId: student.id,
        details: { registrationNumber: student.registrationNumber, assignedBlock: block?.code },
        ipAddress: req.ip,
      });

      const token = signAuthToken({ userId: user.id, role: user.role });
      setAuthCookie(res, token);

      res.status(201).json({
        message: 'Registration successful! Welcome to Andhra University Hostels.',
        user: serializeUser({ ...user, student }),
        assignedBlock: block,
      });
    } catch (err) {
      next(err);
    }
  }
);

const studentLoginSchema = z.object({
  identifier: z.string().trim().min(2, 'Please enter your Registration Number or Email.'),
  password: z.string().min(1, 'Please enter your password.'),
});

router.post(
  '/student/login',
  authLimiter,
  validateBody(studentLoginSchema),
  async (req, res, next) => {
    try {
      const { identifier, password } = req.validated;
      const normalizedUpper = identifier.toUpperCase();
      const normalizedLower = identifier.toLowerCase();

      const user = await prisma.user.findFirst({
        where: {
          role: 'STUDENT',
          OR: [{ username: normalizedUpper }, { email: normalizedLower }],
        },
        include: {
          student: { include: { college: true, branch: true, degree: true } },
        },
      });

      if (!user) {
        return res.status(401).json({ error: 'Invalid registration number/email or password.' });
      }
      if (!user.isActive) {
        return res.status(403).json({ error: 'Your student account is disabled. Please contact the Hostel Office.' });
      }

      if (user.lockedUntil && user.lockedUntil > new Date()) {
        return res.status(423).json({
          error: 'Too many failed login attempts. Please wait 15 minutes before trying again.',
        });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        const attempts = user.failedLoginAttempts + 1;
        const lockedUntil =
          attempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null;
        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginAttempts: attempts, lockedUntil },
        });
        return res.status(401).json({ error: 'Invalid registration number/email or password.' });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });

      const token = signAuthToken({ userId: user.id, role: user.role });
      setAuthCookie(res, token);

      res.json({
        message: `Welcome back, ${user.student?.fullName?.split(' ')[0] || 'Student'}!`,
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

const employeeRegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(100),
  employeeCode: z
    .string()
    .trim()
    .min(2, 'Please enter your Employee ID.')
    .max(40)
    .transform((v) => v.toUpperCase()),
  email: z.string().trim().email('Please enter a valid email address.').transform((v) => v.toLowerCase()),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number.'),
  subRole: z.enum(['HOSTEL_MANAGER', 'CASHIER'], {
    errorMap: () => ({ message: 'Please select Hostel Manager or Cashier.' }),
  }),
  password: z.string().min(6, 'Password must be at least 6 characters long.').max(100),
});

router.post(
  '/employee/register',
  authLimiter,
  validateBody(employeeRegisterSchema),
  async (req, res, next) => {
    try {
      const d = req.validated;

      const existingCode = await prisma.employee.findUnique({
        where: { employeeCode: d.employeeCode },
      });
      if (existingCode) {
        return res.status(409).json({ error: 'An employee with this Employee ID is already registered.' });
      }

      const existingEmail = await prisma.user.findUnique({
        where: { email: d.email },
      });
      if (existingEmail) {
        return res.status(409).json({ error: 'An account with this email address already exists.' });
      }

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
          },
        });
        return { ...user, employee };
      });

      await logAudit({
        actorUserId: created.id,
        actorRole: created.role,
        actorName: created.employee.fullName,
        action: 'EMPLOYEE_REGISTERED',
        entityType: 'Employee',
        entityId: created.employee.id,
        details: { employeeCode: created.employee.employeeCode, subRole: created.employee.subRole },
        ipAddress: req.ip,
      });

      const token = signAuthToken({ userId: created.id, role: created.role });
      setAuthCookie(res, token);

      res.status(201).json({
        message: `Registration successful! Welcome, ${created.employee.fullName}.`,
        user: serializeUser(created),
      });
    } catch (err) {
      next(err);
    }
  }
);

const employeeLoginSchema = z.object({
  identifier: z.string().trim().min(2, 'Please enter your Employee Code or Email.'),
  password: z.string().min(1, 'Please enter your password.'),
});

router.post(
  '/employee/login',
  authLimiter,
  validateBody(employeeLoginSchema),
  async (req, res, next) => {
    try {
      const { identifier, password } = req.validated;
      const user = await prisma.user.findFirst({
        where: {
          role: { in: ['HOSTEL_MANAGER', 'CASHIER'] },
          OR: [{ username: identifier.toUpperCase() }, { email: identifier.toLowerCase() }],
        },
        include: { employee: true },
      });

      if (!user) {
        return res.status(401).json({ error: 'Invalid employee credentials.' });
      }
      if (!user.isActive) {
        return res.status(403).json({ error: 'This employee account has been disabled by Admin.' });
      }
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        return res.status(423).json({
          error: 'Account temporarily locked after repeated failed logins. Try again in 15 minutes.',
        });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        const attempts = user.failedLoginAttempts + 1;
        const lockedUntil =
          attempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null;
        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginAttempts: attempts, lockedUntil },
        });
        return res.status(401).json({ error: 'Invalid employee credentials.' });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });

      const token = signAuthToken({ userId: user.id, role: user.role });
      setAuthCookie(res, token);

      await logAudit({
        actorUserId: user.id,
        actorRole: user.role,
        actorName: user.employee?.fullName || user.username,
        action: 'EMPLOYEE_LOGIN',
        entityType: 'User',
        entityId: user.id,
        ipAddress: req.ip,
      });

      res.json({
        message: `Welcome back, ${user.employee?.fullName || 'Staff'}!`,
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

const adminLoginSchema = z.object({
  username: z.string().trim().min(1, 'Please enter the admin username.'),
  password: z.string().min(1, 'Please enter your password.'),
});

router.post(
  '/admin/login',
  adminAuthLimiter,
  validateBody(adminLoginSchema),
  async (req, res, next) => {
    try {
      const { username, password } = req.validated;
      const user = await prisma.user.findFirst({
        where: {
          role: 'ADMIN',
          username,
        },
      });

      if (!user) {
        await logAudit({
          actorRole: 'ANONYMOUS',
          actorName: username,
          action: 'ADMIN_LOGIN_FAILED',
          entityType: 'User',
          details: { reason: 'Unknown username' },
          ipAddress: req.ip,
        });
        return res.status(401).json({ error: 'Invalid administrator credentials.' });
      }

      if (!user.isActive) {
        return res.status(403).json({ error: 'Administrator account is disabled.' });
      }

      if (user.lockedUntil && user.lockedUntil > new Date()) {
        const minsLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
        return res.status(423).json({
          error: `Admin account locked due to 5 failed login attempts. Try again in ${minsLeft} minute(s).`,
        });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        const attempts = user.failedLoginAttempts + 1;
        const locked = attempts >= MAX_FAILED_ATTEMPTS;
        const lockedUntil = locked ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null;

        await prisma.user.update({
          where: { id: user.id },
          data: { failedLoginAttempts: attempts, lockedUntil },
        });

        await logAudit({
          actorUserId: user.id,
          actorRole: 'ADMIN',
          actorName: user.username,
          action: locked ? 'ADMIN_ACCOUNT_LOCKED' : 'ADMIN_LOGIN_FAILED',
          entityType: 'User',
          entityId: user.id,
          details: { attempts },
          ipAddress: req.ip,
        });

        if (locked) {
          return res.status(423).json({
            error: `Account locked for ${LOCK_MINUTES} minutes after 5 consecutive failed attempts.`,
          });
        }
        return res.status(401).json({
          error: `Invalid administrator credentials. (${MAX_FAILED_ATTEMPTS - attempts} attempt(s) remaining)`,
        });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });

      const token = signAuthToken({ userId: user.id, role: user.role });
      setAuthCookie(res, token);

      await logAudit({
        actorUserId: user.id,
        actorRole: 'ADMIN',
        actorName: user.username,
        action: 'ADMIN_LOGIN_SUCCESS',
        entityType: 'User',
        entityId: user.id,
        ipAddress: req.ip,
      });

      res.json({
        message: 'Administrator signed in.',
        user: serializeUser(user),
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/logout', requireAuth, (req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'You have been signed out.' });
});

export default router;
