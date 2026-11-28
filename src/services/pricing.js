import { AppError } from '../utils/errors.js';

export function unitPrice(product) {
  if (product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.price) {
    return product.discountPrice;
  }
  return product.price;
}

export function computeDiscount(coupon, subtotal) {
  if (!coupon || !coupon.active) {
    throw new AppError('That coupon is not active.', 400, 'COUPON_INACTIVE');
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw new AppError('That coupon has expired.', 400, 'COUPON_EXPIRED');
  }
  if (subtotal < (coupon.minOrder || 0)) {
    throw new AppError(
      `Add items worth at least ₹${coupon.minOrder} to use ${coupon.code}.`,
      400,
      'COUPON_MINIMUM',
    );
  }
  let discount = coupon.type === 'percent'
    ? Math.round((subtotal * coupon.value) / 100)
    : Math.round(coupon.value);
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  return Math.min(discount, subtotal);
}

export function shippingFee(subtotal, { express = false, expressAllowed = true } = {}) {
  if (subtotal <= 0) return 0;
  if (express) {
    if (!expressAllowed) {
      throw new AppError('Express delivery is not available for this order.', 400, 'NO_EXPRESS');
    }
    return 149;
  }
  return subtotal >= 999 ? 0 : 79;
}

export function summarize({ lines, coupon, shipping }) {
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  let discount = 0;
  let couponWarning = null;
  if (coupon) {
    try {
      discount = computeDiscount(coupon, subtotal);
    } catch (error) {
      couponWarning = error.message;
      discount = 0;
    }
  }
  const fee = shipping ?? shippingFee(subtotal);
  const total = Math.max(0, subtotal - discount + fee);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  return { subtotal, discount, shipping: fee, total, itemCount, couponWarning };
}
