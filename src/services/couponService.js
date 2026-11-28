import { Coupon } from '../models/Coupon.js';
import { AppError } from '../utils/errors.js';

export async function listCoupons() {
  const coupons = await Coupon.find({ active: true }).sort({ code: 1 }).lean();
  return coupons
    .filter((coupon) => !coupon.expiresAt || new Date(coupon.expiresAt) > new Date())
    .map((coupon) => ({
      code: coupon.code,
      description: coupon.description,
      type: coupon.type,
      value: coupon.value,
      minOrder: coupon.minOrder,
      maxDiscount: coupon.maxDiscount,
    }));
}

export async function findCoupon(code) {
  if (!code) return null;
  const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });
  if (!coupon) throw new AppError(`I couldn't find a coupon called ${String(code).toUpperCase()}.`, 404, 'COUPON_NOT_FOUND');
  return coupon;
}
