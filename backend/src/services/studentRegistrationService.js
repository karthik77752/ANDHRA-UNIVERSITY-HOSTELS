import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';

export const studentRegistrationSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter the student’s full name (at least 2 characters).').max(100),
  registrationNumber: z
    .string()
    .trim()
    .min(4, 'Registration number must be at least 4 characters.')
    .max(40)
    .transform((v) => v.toUpperCase()),
  collegeId: z.string().min(1, 'Please select a college.'),
  customCollegeName: z.string().trim().max(150).optional().nullable(),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number.'),
  email: z.string().trim().email('Please enter a valid email address.').transform((v) => v.toLowerCase()),
  branchId: z.string().min(1, 'Please select a branch.'),
  gender: z.enum(['MALE', 'FEMALE'], { errorMap: () => ({ message: 'Please select Male or Female.' }) }),
  yearOfStudy: z.enum(['1', '2', '3', '4', 'PG-1', 'PG-2'], {
    errorMap: () => ({ message: 'Please select a valid year of study.' }),
  }),
  degreeId: z.string().min(1, 'Please select a degree.'),
  password: z.string().min(6, 'Password must be at least 6 characters long.').max(100),
});

export async function createStudentAccount(data) {
  const [college, branch, degree] = await Promise.all([
    prisma.college.findFirst({ where: { id: data.collegeId, isActive: true } }),
    prisma.branch.findFirst({ where: { id: data.branchId, isActive: true } }),
    prisma.degree.findFirst({ where: { id: data.degreeId, isActive: true } }),
  ]);

  if (!college) {
    const err = new Error('Selected college is not valid.');
    err.statusCode = 400;
    throw err;
  }
  if (!branch) {
    const err = new Error('Selected branch is not valid.');
    err.statusCode = 400;
    throw err;
  }
  if (!degree) {
    const err = new Error('Selected degree is not valid.');
    err.statusCode = 400;
    throw err;
  }

  const isOtherCollege = college.name.toLowerCase() === 'other';
  if (isOtherCollege && (!data.customCollegeName || data.customCollegeName.trim().length < 3)) {
    const err = new Error('Please enter your college name when selecting "Other".');
    err.statusCode = 400;
    throw err;
  }

  const existingEmail = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingEmail) {
    const err = new Error('An account with this email address already exists.');
    err.statusCode = 409;
    throw err;
  }

  const existingReg = await prisma.student.findUnique({
    where: { registrationNumber: data.registrationNumber },
  });
  if (existingReg) {
    const err = new Error('A student with this registration number is already registered.');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(data.password, 10);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: data.email,
        username: data.registrationNumber,
        passwordHash,
        role: 'STUDENT',
        isActive: true,
      },
    });

    const student = await tx.student.create({
      data: {
        userId: user.id,
        fullName: data.fullName,
        registrationNumber: data.registrationNumber,
        collegeId: college.id,
        customCollegeName: isOtherCollege ? data.customCollegeName.trim() : null,
        mobileNumber: data.mobileNumber,
        email: data.email,
        branchId: branch.id,
        gender: data.gender,
        yearOfStudy: data.yearOfStudy,
        degreeId: degree.id,
      },
      include: {
        college: true,
        branch: true,
        degree: true,
      },
    });

    return { user, student };
  });

  return created;
}
