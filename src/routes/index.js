import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { login, register } from '../services/authService.js';
import {
  addToCart,
  applyCoupon,
  clearCart,
  presentCart,
  removeCoupon,
  removeFromCart,
  updateCartItemQuantity,
} from '../services/cartService.js';
import { listCoupons } from '../services/couponService.js';
import { checkDeliveryAvailability } from '../services/deliveryService.js';
import { cancelOrder, getCheckoutSummary, getOrderDetails, getOrders, placeOrder } from '../services/orderService.js';
import {
  getProductDetails,
  getProductReviews,
  getRelatedProducts,
  listCategories,
  searchProducts,
} from '../services/productService.js';
import { getProfile, addAddress, removeAddress, updateProfile } from '../services/userService.js';
import { chat, currentConversation, streamChat } from '../controllers/agentController.js';
import { createVoiceSession, runVoiceTool, saveVoiceTurns } from '../controllers/voiceController.js';

const router = Router();

const credentials = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email(),
  password: z.string().min(8).max(100),
});

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'velora' });
});

router.post('/auth/register', asyncHandler(async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success || !parsed.data.name) throw new AppError('Enter your name, email, and a password of at least 8 characters.', 400, 'INVALID_INPUT');
  res.status(201).json(await register(parsed.data));
}));

router.post('/auth/login', asyncHandler(async (req, res) => {
  const parsed = credentials.omit({ name: true }).safeParse(req.body);
  if (!parsed.success) throw new AppError('Enter a valid email and password.', 400, 'INVALID_INPUT');
  res.json(await login(parsed.data));
}));

router.get('/auth/me', requireAuth, asyncHandler(async (req, res) => {
  res.json({ user: await getProfile(req.user._id) });
}));

router.post('/auth/logout', (_req, res) => {
  res.json({ ok: true });
});

router.get('/categories', asyncHandler(async (_req, res) => {
  res.json({ categories: await listCategories() });
}));

// Lists are card-sized (slim) and cacheable for a short time. Product detail stays full.
const listProducts = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
  res.json(await searchProducts({ ...req.query, slim: true }));
});
router.get('/products/search', listProducts);
router.get('/products', listProducts);

router.get('/products/:id', asyncHandler(async (req, res) => {
  res.json({ product: await getProductDetails(req.params.id) });
}));

router.get('/products/:id/reviews', asyncHandler(async (req, res) => {
  res.json(await getProductReviews(req.params.id));
}));

router.get('/products/:id/related', asyncHandler(async (req, res) => {
  res.json({ products: await getRelatedProducts(req.params.id) });
}));

router.get('/cart', requireAuth, asyncHandler(async (req, res) => {
  res.json({ cart: await presentCart(req.user._id) });
}));

router.post('/cart/items', requireAuth, asyncHandler(async (req, res) => {
  const { cart } = await addToCart(req.user._id, req.body.productId, req.body.quantity || 1);
  res.status(201).json({ cart });
}));

router.patch('/cart/items/:productId', requireAuth, asyncHandler(async (req, res) => {
  const cart = await updateCartItemQuantity(req.user._id, req.params.productId, req.body.quantity);
  res.json({ cart });
}));

router.delete('/cart/items/:productId', requireAuth, asyncHandler(async (req, res) => {
  const { cart } = await removeFromCart(req.user._id, req.params.productId);
  res.json({ cart });
}));

router.delete('/cart', requireAuth, asyncHandler(async (req, res) => {
  res.json({ cart: await clearCart(req.user._id) });
}));

router.post('/cart/coupon', requireAuth, asyncHandler(async (req, res) => {
  res.json({ cart: await applyCoupon(req.user._id, req.body.code || req.body.couponCode) });
}));

router.delete('/cart/coupon', requireAuth, asyncHandler(async (req, res) => {
  res.json({ cart: await removeCoupon(req.user._id) });
}));

router.get('/coupons', asyncHandler(async (_req, res) => {
  res.json({ coupons: await listCoupons() });
}));

router.get('/orders', requireAuth, asyncHandler(async (req, res) => {
  res.json({ orders: await getOrders(req.user._id) });
}));

router.get('/orders/:id', requireAuth, asyncHandler(async (req, res) => {
  res.json({ order: await getOrderDetails(req.user._id, req.params.id) });
}));

router.post('/orders', requireAuth, asyncHandler(async (req, res) => {
  if (req.body.confirm !== true) {
    throw new AppError('Confirm the order before placing it.', 400, 'CONFIRMATION_REQUIRED');
  }
  const order = await placeOrder(req.user._id, {
    addressId: req.body.addressId,
    paymentMethod: req.body.paymentMethod,
    express: Boolean(req.body.express),
  });
  res.status(201).json({ order });
}));

router.post('/orders/:id/cancel', requireAuth, asyncHandler(async (req, res) => {
  if (req.body.confirm !== true) {
    throw new AppError('Confirm the cancellation before continuing.', 400, 'CONFIRMATION_REQUIRED');
  }
  res.json({ order: await cancelOrder(req.user._id, req.params.id) });
}));

router.get('/checkout/summary', requireAuth, asyncHandler(async (req, res) => {
  res.json({
    summary: await getCheckoutSummary(req.user._id, {
      addressId: req.query.addressId,
      paymentMethod: req.query.paymentMethod || 'UPI',
      express: req.query.express === 'true',
    }),
  });
}));

router.get('/delivery/estimate', asyncHandler(async (req, res) => {
  res.json({
    delivery: await checkDeliveryAvailability({
      productId: req.query.productId,
      pincode: req.query.pincode,
      city: req.query.city,
    }),
  });
}));

router.get('/profile', requireAuth, asyncHandler(async (req, res) => {
  res.json({ profile: await getProfile(req.user._id) });
}));

router.patch('/profile', requireAuth, asyncHandler(async (req, res) => {
  res.json({ profile: await updateProfile(req.user._id, req.body || {}) });
}));

router.post('/profile/addresses', requireAuth, asyncHandler(async (req, res) => {
  res.status(201).json({ profile: await addAddress(req.user._id, req.body || {}) });
}));

router.delete('/profile/addresses/:addressId', requireAuth, asyncHandler(async (req, res) => {
  res.json({ profile: await removeAddress(req.user._id, req.params.addressId) });
}));

const agentLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  key: (req) => String(req.user?._id || req.ip),
});

router.get('/agent/conversation', optionalAuth, currentConversation);
router.post('/agent/chat', optionalAuth, agentLimit, chat);
router.post('/agent/stream', optionalAuth, agentLimit, streamChat);

// Voice: sessions are the costly call, so they get the tightest limit.
const voiceSessionLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 12,
  key: (req) => `voice-session:${req.user?._id || req.ip}`,
});
const voiceToolLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 90,
  key: (req) => `voice-tool:${req.user?._id || req.ip}`,
});
router.post('/voice/session', optionalAuth, voiceSessionLimit, createVoiceSession);
router.post('/voice/tool', optionalAuth, voiceToolLimit, runVoiceTool);
router.post('/voice/turns', optionalAuth, voiceToolLimit, saveVoiceTurns);

export default router;
