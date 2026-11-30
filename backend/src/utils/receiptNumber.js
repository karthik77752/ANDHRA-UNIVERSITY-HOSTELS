import crypto from 'crypto';

export function generateReceiptNumber() {
  const year = new Date().getFullYear();
  const stamp = Date.now().toString().slice(-5);
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `AUH-${year}-${stamp}${rand}`;
}
