import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverLogoPath = path.resolve(__dirname, '../../assets/au-logo.png');
const clientLogoPath = path.resolve(__dirname, '../../../frontend/public/images/au-logo.png');

function getLogoPath() {
  if (fs.existsSync(serverLogoPath)) return serverLogoPath;
  if (fs.existsSync(clientLogoPath)) return clientLogoPath;
  return null;
}

function formatInr(amount) {
  return `Rs. ${Number(amount).toLocaleString('en-IN')}/-`;
}

function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

export function streamPaymentReceiptPdf({ payment, res }) {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="AUH-Receipt-${payment.receiptNumber}.pdf"`
  );

  doc.pipe(res);

  // Header Banner
  doc.rect(48, 48, 499, 80).fill('#162238');

  const logoPath = getLogoPath();
  if (logoPath) {
    doc.roundedRect(58, 57, 170, 62, 6).fill('#FFFFFF');
    doc.image(logoPath, 64, 62, { fit: [158, 52], align: 'center', valign: 'center' });
    doc
      .fillColor('#FAF7F2')
      .font('Helvetica-Bold')
      .fontSize(15)
      .text('ANDHRA UNIVERSITY HOSTELS', 240, 68, { width: 295 });
    doc
      .fillColor('#C9A227')
      .font('Helvetica')
      .fontSize(9.5)
      .text('OFFICIAL HOSTEL ADMINISTRATION PAYMENT RECEIPT', 240, 92, { width: 295 });
  } else {
    doc
      .fillColor('#FAF7F2')
      .font('Helvetica-Bold')
      .fontSize(18)
      .text('ANDHRA UNIVERSITY HOSTELS', 68, 66);
    doc
      .fillColor('#C9A227')
      .font('Helvetica')
      .fontSize(10)
      .text('OFFICIAL HOSTEL ADMINISTRATION PAYMENT RECEIPT', 68, 92);
  }

  doc
    .fillColor('#162238')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(`Receipt No: ${payment.receiptNumber}`, 48, 148);
  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(10)
    .text(`Date Issued: ${formatDate(payment.paidAt || payment.createdAt)}`, 330, 150, {
      align: 'right',
      width: 217,
    });

  doc.moveTo(48, 172).lineTo(547, 172).strokeColor('#CBD5E1').stroke();

  // Student Info Section
  const student = payment.student;
  const collegeDisplay =
    student.customCollegeName || student.college?.name || 'Andhra University';

  let y = 188;
  doc.fillColor('#162238').font('Helvetica-Bold').fontSize(11).text('STUDENT DETAILS', 48, y);
  y += 20;

  const studentRows = [
    ['Student Name', student.fullName],
    ['Registration Number', student.registrationNumber],
    ['College', collegeDisplay],
    ['Course / Branch / Year', `${student.degree?.name || ''} • ${student.branch?.name || ''} • Year ${student.yearOfStudy}`],
    ['Mobile / Email', `${student.mobileNumber} • ${student.email}`],
  ];

  for (const [label, val] of studentRows) {
    doc.fillColor('#64748B').font('Helvetica').fontSize(10).text(label, 48, y, { width: 150 });
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10).text(String(val || '—'), 210, y, { width: 335 });
    y += 20;
  }

  y += 10;
  doc.moveTo(48, y).lineTo(547, y).strokeColor('#CBD5E1').stroke();
  y += 18;

  // Payment Details
  doc.fillColor('#162238').font('Helvetica-Bold').fontSize(11).text('PAYMENT SUMMARY', 48, y);
  y += 20;

  const purposeText =
    payment.paymentFor === 'ROOM_FEE'
      ? 'Hostel Room Allotment Fee'
      : 'Monthly Hostel Mess Dues';

  const paymentRows = [
    ['Payment Purpose', purposeText],
    ['Payment Mode', payment.mode === 'CASH' ? 'Cash (Counter)' : 'Online (Razorpay)'],
    ['Transaction / Reference', payment.gatewayPaymentId || payment.gatewayOrderId || 'Counter Cash Receipt'],
    ['Status', payment.status],
  ];

  if (payment.allocation?.room) {
    const rm = payment.allocation.room;
    const floorLabel = rm.floor === 0 ? 'Ground Floor' : `Floor ${rm.floor}`;
    paymentRows.push([
      'Allotted Block & Room',
      `${rm.block?.name || rm.block?.code} — Room ${rm.roomNumber} (${floorLabel})`,
    ]);
  }

  if (payment.messBills?.length) {
    const months = payment.messBills.map((b) => `${b.month} (${formatInr(b.amountInr)})`).join(', ');
    paymentRows.push(['Mess Billing Months', months]);
  }

  if (payment.cashier) {
    paymentRows.push(['Received By Cashier', `${payment.cashier.fullName} (${payment.cashier.employeeCode})`]);
  }

  for (const [label, val] of paymentRows) {
    doc.fillColor('#64748B').font('Helvetica').fontSize(10).text(label, 48, y, { width: 150 });
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(10).text(String(val || '—'), 210, y, { width: 335 });
    y += 20;
  }

  // Highlighted Total Box
  y += 14;
  doc.rect(48, y, 499, 44).fill('#F7F3EA').stroke('#C9A227');
  doc
    .fillColor('#162238')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('TOTAL AMOUNT PAID', 66, y + 15);
  doc
    .fillColor('#162238')
    .font('Helvetica-Bold')
    .fontSize(15)
    .text(formatInr(payment.amountInr), 340, y + 13, { align: 'right', width: 189 });

  // Footer
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(9)
    .text(
      'This is a computer-generated official receipt from Andhra University Hostels Office. Please retain this document for room check-in and hostel clearance.',
      48,
      730,
      { align: 'center', width: 499 }
    );

  doc.end();
}
