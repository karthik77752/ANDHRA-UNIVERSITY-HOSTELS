import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';

/**
 * Payment gateway abstraction layer so Razorpay can be swapped cleanly.
 */
class RazorpayGateway {
  constructor() {
    this.hasLiveTestKeys = Boolean(env.razorpayKeyId && env.razorpayKeySecret);
    this.secret = env.razorpayKeySecret || 'local-dev-razorpay-test-secret';
    this.keyId = env.razorpayKeyId || 'rzp_test_local_simulator';

    if (this.hasLiveTestKeys) {
      this.client = new Razorpay({
        key_id: env.razorpayKeyId,
        key_secret: env.razorpayKeySecret,
      });
    }
  }

  getGatewayName() {
    return 'RAZORPAY';
  }

  isSimulatedMode() {
    return !this.hasLiveTestKeys;
  }

  getPublicKey() {
    return this.keyId;
  }

  async createOrder({ amountInr, receiptNumber, notes = {} }) {
    const amountPaise = Math.round(Number(amountInr) * 100);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw new Error('Invalid payment amount.');
    }

    if (this.hasLiveTestKeys) {
      const order = await this.client.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: receiptNumber,
        notes,
      });
      return {
        orderId: order.id,
        amountPaise: order.amount,
        currency: order.currency,
        simulated: false,
      };
    }

    // Fallback test-mode order when RAZORPAY_KEY_ID/SECRET are not yet provided in .env
    const simulatedOrderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
    return {
      orderId: simulatedOrderId,
      amountPaise,
      currency: 'INR',
      simulated: true,
    };
  }

  computeSignature(orderId, paymentId) {
    return crypto
      .createHmac('sha256', this.secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
  }

  verifySignature({ orderId, paymentId, signature }) {
    if (!orderId || !paymentId || !signature) {
      return false;
    }
    const expected = this.computeSignature(orderId, paymentId);
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(String(signature), 'utf8');
    if (a.length !== b.length) {
      return false;
    }
    return crypto.timingSafeEqual(a, b);
  }
}

let gatewayInstance = null;

export function getPaymentGateway() {
  if (!gatewayInstance) {
    gatewayInstance = new RazorpayGateway();
  }
  return gatewayInstance;
}
