import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const demoSeedEnabled = process.env.DEMO_SEED === 'true';

  if (demoSeedEnabled) {
    console.log('[Seed] Demo accounts and test data are enabled.');
  } else {
    console.log('[Seed] Demo accounts and test data are disabled.');
  }
  console.log('Seeding Andhra University Hostels database...');

  const adminUsername = process.env.ADMIN_INITIAL_USERNAME;
  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD;

  if (!adminUsername || !adminPassword || adminPassword.length < 12) {
    throw new Error(
      'Valid ADMIN_INITIAL_USERNAME and ADMIN_INITIAL_PASSWORD are required.'
    );
  }
  // 1. Seed Admin (only create if not already present so password changes persist)
  const existingAdmin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  if (!existingAdmin) {
    const adminHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.create({
      data: {
        username: adminUsername,
        passwordHash: adminHash,
        role: 'ADMIN',
        isActive: true,
        mustChangePassword: true,
      },
    });
  }

  // 2. Seed Colleges
  const collegeList = [
    { name: 'ANDHRA UNIVERSITY COLLEGE OF ENGINEERING', sortOrder: 1 },
    { name: 'ANDHRA UNIVERSITY COLLEGE OF SCIENCE & TECHNOLOGY', sortOrder: 2 },
    { name: 'ANDHRA UNIVERSITY COLLEGE OF ARTS & COMMERCE', sortOrder: 3 },
    { name: 'ANDHRA UNIVERSITY COLLEGE OF PHARMACEUTICAL SCIENCES', sortOrder: 4 },
    { name: 'Other', sortOrder: 999 },
  ];
  for (const col of collegeList) {
    await prisma.college.upsert({
      where: { name: col.name },
      update: { sortOrder: col.sortOrder },
      create: col,
    });
  }

  // 3. Seed Degrees (including B.TECH)
  const degreeNames = ['B.TECH', 'B.Tech', 'M.Tech', 'MCA', 'M.Sc'];
  const degrees = {};
  for (const name of degreeNames) {
    degrees[name] = await prisma.degree.upsert({
      where: { name },
      update: { isActive: true },
      create: { name },
    });
  }

  // 4. Seed Branches (including Marine Engineering & Geoinformatics Engineering)
  const branchData = [
    { name: 'Computer Science & Engineering', code: 'CSE', isItcaTier: false },
    { name: 'IT&CA', code: 'ITCA', isItcaTier: true },
    { name: 'Chemical Engineering', code: 'CHEM', isItcaTier: false },
    { name: 'Electronics & Communication Engineering', code: 'ECE', isItcaTier: false },
    { name: 'Mechanical Engineering', code: 'MECH', isItcaTier: false },
    { name: 'Civil Engineering', code: 'CIVIL', isItcaTier: false },
    { name: 'Electrical & Electronics Engineering', code: 'EEE', isItcaTier: false },
    { name: 'Marine Engineering', code: 'MARINE', isItcaTier: false },
    { name: 'Geoinformatics Engineering', code: 'GEOINF', isItcaTier: false },
  ];
  const branches = {};
  for (const b of branchData) {
    branches[b.name] = await prisma.branch.upsert({
      where: { name: b.name },
      update: { code: b.code, isItcaTier: b.isItcaTier, isActive: true },
      create: b,
    });
  }

  // 5. Seed Blocks (BLOCK-01 .. BLOCK-07)
  const blockSpecs = [
    { code: 'BLOCK-01', name: 'BLOCK-01', genderAllowed: 'MALE', totalFloors: 3 },
    { code: 'BLOCK-02', name: 'BLOCK-02', genderAllowed: 'MALE', totalFloors: 3 },
    { code: 'BLOCK-03', name: 'BLOCK-03', genderAllowed: 'MALE', totalFloors: 3 },
    { code: 'BLOCK-04', name: 'BLOCK-04', genderAllowed: 'FEMALE', totalFloors: 3 },
    { code: 'BLOCK-05', name: 'BLOCK-05', genderAllowed: 'FEMALE', totalFloors: 3 },
    { code: 'BLOCK-06', name: 'BLOCK-06', genderAllowed: 'MALE', totalFloors: 3 },
    { code: 'BLOCK-07', name: 'BLOCK-07', genderAllowed: 'MALE', totalFloors: 3 },
  ];
  const blocks = {};
  for (const bl of blockSpecs) {
    blocks[bl.code] = await prisma.block.upsert({
      where: { code: bl.code },
      update: { totalFloors: bl.totalFloors },
      create: bl,
    });
  }

  // 6. Seed Exact Room Structures per Block
  // BLOCK-01, 02, 03: 96 rooms (Floor 0: 1-32, Floor 1: 33-64, Floor 2: 65-96)
  // BLOCK-04, 05, 07: 102 rooms (Floor 0: 1-34, Floor 1: 35-68, Floor 2: 69-102)
  // BLOCK-06: 204 rooms divided equally across 3 floors (Floor 0: 1-68, Floor 1: 69-136, Floor 2: 137-204)
  const blockRoomConfig = {
    'BLOCK-01': 32,
    'BLOCK-02': 32,
    'BLOCK-03': 32,
    'BLOCK-04': 34,
    'BLOCK-05': 34,
    'BLOCK-07': 34,
    'BLOCK-06': 68,
  };

  const amenitySets = [
    ['Ceiling Fan', 'Study Table', 'Cupboard', 'East Window'],
    ['Ceiling Fan', 'Study Table', 'Cupboard', 'Attached Bath'],
    ['Ceiling Fan', 'Cupboard', 'Balcony Facing', 'LAN Port'],
    ['Ceiling Fan', 'Study Table', 'Wardrobe', 'Courtyard View'],
  ];

  // Seed initial rooms only on a fresh database so production data is never wiped
  const totalRoomCount = await prisma.room.count();

  if (totalRoomCount === 0) {
    await prisma.$transaction(async (tx) => {
      for (const [code, perFloor] of Object.entries(blockRoomConfig)) {
        const block = blocks[code];
        let roomNum = 1;
        for (let floor = 0; floor <= 2; floor++) {
          for (let i = 0; i < perFloor; i++) {
            const amenities = amenitySets[(floor + roomNum) % amenitySets.length];
            await tx.room.create({
              data: {
                blockId: block.id,
                roomNumber: String(roomNum),
                floor,
                capacity: 2,
                currentOccupancy: 0,
                amenities: JSON.stringify(amenities),
              },
            });
            roomNum += 1;
          }
        }
      }
    });
  }

  // 7. Seed Block Assignment Rules
  const existingRulesCount = await prisma.blockRule.count();
  if (existingRulesCount === 0) {
    const rules = [
      // MALE
      {
        priority: 1,
        gender: 'MALE',
        branchId: branches['Chemical Engineering'].id,
        yearOfStudy: '3',
        targetBlockId: blocks['BLOCK-02'].id,
      },
      {
        priority: 2,
        gender: 'MALE',
        degreeId: degrees['M.Tech'].id,
        targetBlockId: blocks['BLOCK-02'].id,
      },
      {
        priority: 3,
        gender: 'MALE',
        yearOfStudy: '1',
        targetBlockId: blocks['BLOCK-07'].id,
      },
      {
        priority: 4,
        gender: 'MALE',
        yearOfStudy: '2',
        targetBlockId: blocks['BLOCK-01'].id,
      },
      {
        priority: 5,
        gender: 'MALE',
        yearOfStudy: '3',
        targetBlockId: blocks['BLOCK-03'].id,
      },
      {
        priority: 6,
        gender: 'MALE',
        yearOfStudy: '4',
        targetBlockId: blocks['BLOCK-06'].id,
      },
      {
        priority: 7,
        gender: 'MALE',
        yearOfStudy: 'PG-1',
        targetBlockId: blocks['BLOCK-06'].id,
      },
      {
        priority: 8,
        gender: 'MALE',
        yearOfStudy: 'PG-2',
        targetBlockId: blocks['BLOCK-06'].id,
      },
      {
        priority: 9,
        gender: 'MALE',
        targetBlockId: blocks['BLOCK-06'].id,
      },
      // FEMALE
      {
        priority: 10,
        gender: 'FEMALE',
        degreeId: degrees['B.TECH'].id,
        targetBlockId: blocks['BLOCK-04'].id,
      },
      {
        priority: 11,
        gender: 'FEMALE',
        degreeId: degrees['B.Tech'].id,
        targetBlockId: blocks['BLOCK-04'].id,
      },
      {
        priority: 12,
        gender: 'FEMALE',
        degreeId: degrees['M.Tech'].id,
        targetBlockId: blocks['BLOCK-05'].id,
      },
      {
        priority: 13,
        gender: 'FEMALE',
        targetBlockId: blocks['BLOCK-05'].id,
      },
    ];

    for (const r of rules) {
      await prisma.blockRule.create({ data: r });
    }
  } else {
    // Ensure Female B.TECH rule exists if rules were already seeded
    const btechUpperRule = await prisma.blockRule.findFirst({
      where: { gender: 'FEMALE', degreeId: degrees['B.TECH'].id },
    });
    if (!btechUpperRule) {
      await prisma.blockRule.create({
        data: {
          priority: 10,
          gender: 'FEMALE',
          degreeId: degrees['B.TECH'].id,
          targetBlockId: blocks['BLOCK-04'].id,
        },
      });
    }
  }

  // 8. Seed Fee Settings
  const fees = [
    {
      key: 'ROOM_FEE_STANDARD',
      label: 'All Branches (Except IT&CA)',
      amountInr: 8180,
      description: 'Annual hostel room & establishment fee for all eligible courses except IT&CA.',
    },
    {
      key: 'ROOM_FEE_ITCA',
      label: 'IT&CA',
      amountInr: 13250,
      description: 'Annual hostel room & establishment fee for IT&CA branch students.',
    },
  ];
  for (const f of fees) {
    await prisma.feeSetting.upsert({
      where: { key: f.key },
      update: { label: f.label, amountInr: f.amountInr, description: f.description },
      create: f,
    });
  }

  // 9. Seed Employees (1 Hostel Manager, 1 Cashier)
  const demoStaffPassword = process.env.DEMO_STAFF_PASSWORD;

  if (!demoStaffPassword || demoStaffPassword.length < 12) {
    throw new Error('DEMO_STAFF_PASSWORD must be at least 12 characters.');
  }

  const staffPasswordHash = await bcrypt.hash(demoStaffPassword, 10);
  const employeesToSeed = [
    {
      employeeCode: 'MGR001',
      fullName: 'Srinivas Rao',
      email: 'manager@auhostels.edu',
      mobileNumber: '9848011223',
      subRole: 'HOSTEL_MANAGER',
    },
    {
      employeeCode: 'CSH001',
      fullName: 'Lakshmi Devi',
      email: 'cashier@auhostels.edu',
      mobileNumber: '9848044556',
      subRole: 'CASHIER',
    },
  ];

  for (const emp of employeesToSeed) {
    const exists = await prisma.employee.findUnique({ where: { employeeCode: emp.employeeCode } });
    if (!exists) {
      const u = await prisma.user.create({
        data: {
          username: emp.employeeCode,
          email: emp.email,
          passwordHash: staffPasswordHash,
          role: emp.subRole,
          isActive: true,
        },
      });
      await prisma.employee.create({
        data: {
          userId: u.id,
          ...emp,
        },
      });
    }
  }

  // 10. Seed Sample Students & Mess Bills
  const auEngCollege = await prisma.college.findUnique({
    where: { name: 'ANDHRA UNIVERSITY COLLEGE OF ENGINEERING' },
  });
  const demoStudentPassword = process.env.DEMO_STUDENT_PASSWORD;

  if (!demoStudentPassword || demoStudentPassword.length < 12) {
    throw new Error('DEMO_STUDENT_PASSWORD must be at least 12 characters.');
  }

  const studentPasswordHash = await bcrypt.hash(demoStudentPassword, 10);

  const sampleStudents = [
    {
      fullName: 'Ravi Teja',
      registrationNumber: 'AU2026CS001',
      email: 'ravi.teja@auhostels.edu',
      mobileNumber: '9123456780',
      gender: 'MALE',
      yearOfStudy: '1',
      degreeId: degrees['B.TECH'].id,
      branchId: branches['Computer Science & Engineering'].id,
    },
    {
      fullName: 'Sai Kiran',
      registrationNumber: 'AU2024CH012',
      email: 'sai.kiran@auhostels.edu',
      mobileNumber: '9123456781',
      gender: 'MALE',
      yearOfStudy: '3',
      degreeId: degrees['B.TECH'].id,
      branchId: branches['Chemical Engineering'].id,
    },
    {
      fullName: 'Priya Darshini',
      registrationNumber: 'AU2025IT007',
      email: 'priya.d@auhostels.edu',
      mobileNumber: '9123456782',
      gender: 'FEMALE',
      yearOfStudy: '2',
      degreeId: degrees['B.TECH'].id,
      branchId: branches['IT&CA'].id,
    },
    {
      fullName: 'Anil Kumar',
      registrationNumber: 'AU2025EC019',
      email: 'anil.kumar@auhostels.edu',
      mobileNumber: '9123456783',
      gender: 'MALE',
      yearOfStudy: '2',
      degreeId: degrees['B.TECH'].id,
      branchId: branches['Electronics & Communication Engineering'].id,
    },
  ];

  const createdStudents = {};
  for (const st of sampleStudents) {
    let student = await prisma.student.findUnique({
      where: { registrationNumber: st.registrationNumber },
    });
    if (!student) {
      const u = await prisma.user.create({
        data: {
          username: st.registrationNumber,
          email: st.email,
          passwordHash: studentPasswordHash,
          role: 'STUDENT',
          isActive: true,
        },
      });
      student = await prisma.student.create({
        data: {
          userId: u.id,
          collegeId: auEngCollege.id,
          ...st,
        },
      });
    }
    createdStudents[st.registrationNumber] = student;
  }

  // Allocate Room 1 in BLOCK-01 to Anil Kumar (AU2025EC019)
  const anil = createdStudents['AU2025EC019'];
  if (anil) {
    const existingAlloc = await prisma.roomAllocation.findUnique({ where: { studentId: anil.id } });
    if (!existingAlloc) {
      const room1 = await prisma.room.findUnique({
        where: { blockId_roomNumber: { blockId: blocks['BLOCK-01'].id, roomNumber: '1' } },
      });
      if (room1) {
        const pay = await prisma.payment.upsert({
          where: { receiptNumber: 'AUH-2026-SEED001' },
          update: {},
          create: {
            receiptNumber: 'AUH-2026-SEED001',
            studentId: anil.id,
            paymentFor: 'ROOM_FEE',
            amountInr: 8180,
            mode: 'ONLINE',
            status: 'SUCCESS',
            gatewayName: 'RAZORPAY',
            gatewayOrderId: 'order_seed_001',
            gatewayPaymentId: 'pay_seed_001',
            feeTierKey: 'ROOM_FEE_STANDARD',
            paidAt: new Date(),
          },
        });
        await prisma.room.update({
          where: { id: room1.id },
          data: { currentOccupancy: { increment: 1 } },
        });
        await prisma.roomAllocation.create({
          data: {
            studentId: anil.id,
            roomId: room1.id,
            paymentId: pay.id,
            status: 'ACTIVE',
          },
        });
      }
    }
  }

  // Seed sample Mess Bills
  const billsSeed = [
    { reg: 'AU2026CS001', month: '2026-10', amountInr: 3250, dueDate: '2026-10-10', status: 'PENDING' },
    { reg: 'AU2026CS001', month: '2026-11', amountInr: 3480, dueDate: '2026-11-10', status: 'PENDING' },
    { reg: 'AU2024CH012', month: '2026-11', amountInr: 3120, dueDate: '2026-11-10', status: 'PENDING' },
    { reg: 'AU2025IT007', month: '2026-11', amountInr: 3590, dueDate: '2026-11-10', status: 'PENDING' },
    { reg: 'AU2025EC019', month: '2026-10', amountInr: 3300, dueDate: '2026-10-10', status: 'PAID' },
    { reg: 'AU2025EC019', month: '2026-11', amountInr: 3410, dueDate: '2026-11-10', status: 'PENDING' },
  ];

  for (const b of billsSeed) {
    const st = createdStudents[b.reg];
    if (!st) continue;
    const exists = await prisma.messBill.findUnique({
      where: { studentId_month: { studentId: st.id, month: b.month } },
    });
    if (!exists) {
      let paymentId = null;
      if (b.status === 'PAID') {
        const p = await prisma.payment.create({
          data: {
            receiptNumber: `AUH-2026-MESS-${st.registrationNumber}`,
            studentId: st.id,
            paymentFor: 'MESS_DUES',
            amountInr: b.amountInr,
            mode: 'ONLINE',
            status: 'SUCCESS',
            gatewayName: 'RAZORPAY',
            gatewayOrderId: `order_mess_${st.registrationNumber}`,
            gatewayPaymentId: `pay_mess_${st.registrationNumber}`,
            paidAt: new Date(),
          },
        });
        paymentId = p.id;
      }
      await prisma.messBill.create({
        data: {
          studentId: st.id,
          month: b.month,
          amountInr: b.amountInr,
          dueDate: new Date(b.dueDate),
          status: b.status,
          paymentId,
        },
      });
    }
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
