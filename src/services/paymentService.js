import { AppError } from '../utils/errors.js';

const METHODS = new Set(['UPI', 'CARD', 'COD']);

/**
 * Simulated payments. Replace this module with a real provider later.
 * Callers pass a method and an amount. Card numbers are never accepted.
 */
export async function charge({ method, amount }) {
  const normalized = String(method || '').toUpperCase();
  if (!METHODS.has(normalized)) {
    throw new AppError('Choose UPI, card, or cash on delivery.', 400, 'PAYMENT_METHOD');
  }
  if (!Number.isFinite(amount) || amount < 0) {
    throw new AppError('The payable amount is invalid.', 400, 'PAYMENT_AMOUNT');
  }
  if (normalized === 'COD') {
    if (amount > 50000) {
      throw new AppError('Cash on delivery is available for orders up to ₹50,000.', 400, 'COD_LIMIT');
    }
    return {
      status: 'cod_pending',
      provider: 'simulated',
      method: normalized,
      transactionId: null,
    };
  }
  return {
    status: 'paid',
    provider: 'simulated',
    method: normalized,
    transactionId: `sim_${Date.now().toString(36)}`,
  };
}
