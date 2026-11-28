import { Cart } from '../models/Cart.js';
import { CartItem } from '../models/CartItem.js';
import { AppError } from '../utils/errors.js';
import { clampInt } from '../utils/ids.js';
import { findCoupon } from './couponService.js';
import { shippingFee, summarize, unitPrice } from './pricing.js';
import { presentProduct } from './presenters.js';
import { requirePurchasable } from './productService.js';

async function requireUser(userId) {
  if (!userId) {
    throw new AppError('Please log in before I can access your cart.', 401, 'AUTH_REQUIRED');
  }
}

async function getOrCreateCart(userId) {
  await requireUser(userId);
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId });
  return cart;
}

async function loadLines(cart) {
  const items = await CartItem.find({ cart: cart._id });
  const lines = [];
  for (const item of items) {
    const product = await item.populate('product').then(() => item.product);
    if (!product) continue;
    const price = unitPrice(product);
    lines.push({
      itemId: String(item._id),
      productId: String(product._id),
      quantity: item.quantity,
      unitPrice: price,
      lineTotal: price * item.quantity,
      stock: product.stock,
      product,
    });
  }
  return lines;
}

async function couponFor(cart) {
  if (!cart.couponCode) return null;
  try {
    return await findCoupon(cart.couponCode);
  } catch {
    return null;
  }
}

export async function presentCart(userId) {
  const cart = await getOrCreateCart(userId);
  const lines = await loadLines(cart);
  const coupon = await couponFor(cart);
  const totals = summarize({
    lines,
    coupon,
    shipping: shippingFee(lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)),
  });
  return {
    id: String(cart._id),
    items: lines.map((line) => {
      const card = presentProduct(line.product);
      return {
        productId: line.productId,
        name: card.name,
        slug: card.slug,
        brand: card.brand,
        image: card.image,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        lineTotal: line.lineTotal,
        stock: line.stock,
        available: card.available,
      };
    }),
    coupon: coupon ? { code: coupon.code, description: coupon.description } : null,
    ...totals,
  };
}

export async function addToCart(userId, productId, quantity = 1) {
  const qty = clampInt(quantity, 1, 10, 1);
  const cart = await getOrCreateCart(userId);
  const product = await requirePurchasable(productId, qty);
  const existing = await CartItem.findOne({ cart: cart._id, product: product._id });
  const nextQty = (existing?.quantity || 0) + qty;
  if (nextQty > product.stock) {
    throw new AppError(`Only ${product.stock} units of ${product.name} are in stock.`, 409, 'INSUFFICIENT_STOCK');
  }
  if (nextQty > 10) {
    throw new AppError('You can add up to 10 units of a product.', 400, 'QUANTITY_LIMIT');
  }
  if (existing) {
    existing.quantity = nextQty;
    await existing.save();
  } else {
    await CartItem.create({ cart: cart._id, product: product._id, quantity: qty });
  }
  const view = await presentCart(userId);
  return { cart: view, added: { productId: String(product._id), name: product.name, quantity: qty } };
}

export async function updateCartItemQuantity(userId, productId, quantity) {
  const qty = clampInt(quantity, 1, 10, 1);
  const cart = await getOrCreateCart(userId);
  const product = await requirePurchasable(productId, qty);
  const item = await CartItem.findOne({ cart: cart._id, product: product._id });
  if (!item) throw new AppError(`${product.name} is not in your cart.`, 404, 'NOT_IN_CART');
  item.quantity = qty;
  await item.save();
  return presentCart(userId);
}

export async function removeFromCart(userId, productId) {
  const cart = await getOrCreateCart(userId);
  const product = await requirePurchasable(productId, 1).catch(async (error) => {
    if (error.code === 'OUT_OF_STOCK' || error.code === 'INSUFFICIENT_STOCK') {
      const { Product } = await import('../models/Product.js');
      const { isObjectId } = await import('../utils/ids.js');
      const found = await Product.findOne(isObjectId(productId) ? { _id: productId } : { slug: productId });
      if (!found) throw error;
      return found;
    }
    throw error;
  });
  const deleted = await CartItem.findOneAndDelete({ cart: cart._id, product: product._id });
  if (!deleted) throw new AppError(`${product.name} is not in your cart.`, 404, 'NOT_IN_CART');
  const view = await presentCart(userId);
  return { cart: view, removed: { productId: String(product._id), name: product.name } };
}

export async function clearCart(userId) {
  const cart = await getOrCreateCart(userId);
  await CartItem.deleteMany({ cart: cart._id });
  cart.couponCode = null;
  await cart.save();
  return presentCart(userId);
}

export async function applyCoupon(userId, code) {
  const cart = await getOrCreateCart(userId);
  const coupon = await findCoupon(code);
  const lines = await loadLines(cart);
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const { computeDiscount } = await import('./pricing.js');
  computeDiscount(coupon, subtotal);
  cart.couponCode = coupon.code;
  await cart.save();
  return presentCart(userId);
}

export async function removeCoupon(userId) {
  const cart = await getOrCreateCart(userId);
  cart.couponCode = null;
  await cart.save();
  return presentCart(userId);
}

export async function assertOwnsCart(userId, cartId) {
  await requireUser(userId);
  if (!cartId) return;
  const cart = await Cart.findById(cartId);
  if (cart && String(cart.user) !== String(userId)) {
    throw new AppError('You can only access your own cart.', 403, 'FORBIDDEN');
  }
}
