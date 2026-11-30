import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'dev-fallback-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  adminInitialUsername: process.env.ADMIN_INITIAL_USERNAME || 'Andhra University',
  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || 'Karthik',
  paymentGateway: process.env.PAYMENT_GATEWAY || 'razorpay',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  roomLockMinutes: Number(process.env.ROOM_LOCK_MINUTES || 10),
};
