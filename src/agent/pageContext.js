import { z } from 'zod';
import { isObjectId } from '../utils/ids.js';

export const pageContextSchema = z.object({
  pageType: z.string().optional(),
  productId: z.string().optional(),
  productSlug: z.string().optional(),
  productName: z.string().optional(),
  cartId: z.string().optional(),
  searchQuery: z.string().optional(),
  category: z.string().optional(),
  orderId: z.string().optional(),
}).passthrough();

const PAGE_TYPES = new Set(['home', 'product', 'product-list', 'cart', 'checkout', 'orders', 'order', 'profile', 'login', 'register', 'unknown']);

/** Keeps only known, bounded page fields. The browser never gets to inject free-form context. */
export function sanitizeContext(input = {}) {
  const pageType = PAGE_TYPES.has(input.pageType) ? input.pageType : 'unknown';
  const context = { pageType };
  const clip = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  if (isObjectId(input.productId || '')) context.productId = input.productId;
  const slug = clip(input.productSlug, 80);
  const name = clip(input.productName, 140);
  const query = clip(input.searchQuery, 160);
  const category = clip(input.category, 60);
  if (slug) context.productSlug = slug;
  if (name) context.productName = name;
  if (query) context.searchQuery = query;
  if (category) context.category = category;
  if (isObjectId(input.cartId || '')) context.cartId = input.cartId;
  if (isObjectId(input.orderId || '')) context.orderId = input.orderId;
  return context;
}

export function cleanGuestKey(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(value) ? value : null;
}
