import { PendingAction } from '../../models/PendingAction.js';
import { AppError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import { searchKnowledgeBase } from '../../rag/search.js';
import {
  addToCart,
  applyCoupon,
  assertOwnsCart,
  clearCart,
  presentCart,
  removeCoupon,
  removeFromCart,
  updateCartItemQuantity,
} from '../../services/cartService.js';
import { listCoupons } from '../../services/couponService.js';
import { checkDeliveryAvailability, estimateDeliveryDate } from '../../services/deliveryService.js';
import {
  cancelOrder,
  getCheckoutSummary,
  getOrderDetails,
  getOrders,
  placeOrder,
  trackOrder,
} from '../../services/orderService.js';
import {
  checkProductAvailability,
  getProductForModel,
  getProductReviews,
  getRelatedProducts,
  searchProducts,
} from '../../services/productService.js';
import { defaultAddress } from '../../services/userService.js';
import { User } from '../../models/User.js';

const PATHS = [
  /^\/$/,
  /^\/products$/,
  /^\/product\/[a-z0-9-]+$/,
  /^\/cart$/,
  /^\/checkout$/,
  /^\/orders$/,
  /^\/orders\/[a-f\d]{24}$/i,
  /^\/profile$/,
  /^\/login$/,
];

function ok(result, ui = null) {
  return { ok: true, result, ui };
}

function failure(error) {
  if (error instanceof AppError) {
    return { ok: false, error: { code: error.code, message: error.message } };
  }
  logger.error('tool.unexpected', { message: error.message });
  return { ok: false, error: { code: 'TOOL_FAILED', message: 'That action could not be completed.' } };
}

function userId(ctx) {
  return ctx.user?.id || ctx.user?._id || null;
}

function requireUser(ctx) {
  const id = userId(ctx);
  if (!id) throw new AppError('Please log in before I can access your cart.', 401, 'AUTH_REQUIRED');
  return id;
}

function productId(args, ctx) {
  return args.productId || args.slug || ctx.pageContext?.productId || ctx.pageContext?.productSlug || null;
}

function isAffirmative(text) {
  const value = String(text || '').trim();
  if (!value || value.length > 180) return false;
  return /^(yes|yeah|yep|yup|sure|ok|okay|confirm|confirmed|go ahead|please do|do it|place it|yes please)\b/i.test(value)
    || /^yes[,!]?\s+(please\s+)?(place|confirm|cancel)/i.test(value)
    || /^confirm (the )?(order|cancellation)/i.test(value);
}

async function rememberProducts(ctx, products) {
  const rows = (products || []).slice(0, 8).map((product, index) => ({
    position: index + 1,
    productId: product.productId || product.id,
    name: product.name,
    brand: product.brand,
    effectivePrice: product.effectivePrice,
    rating: product.rating,
    slug: product.slug,
    cameraQuality: product.cameraQuality || null,
    highlight: product.highlights?.[0] || '',
    stock: product.stock,
  }));
  ctx.memoryUpdates = { ...(ctx.memoryUpdates || {}), lastResults: rows };
  return rows;
}

function focus(ctx, product) {
  if (!product) return;
  ctx.memoryUpdates = {
    ...(ctx.memoryUpdates || {}),
    lastFocusedProductId: product.productId || product.id,
    lastFocusedName: product.name,
  };
}

async function latestOrderId(id) {
  const orders = await getOrders(id);
  if (!orders.length) throw new AppError("You don't have any orders yet.", 404, 'ORDER_NOT_FOUND');
  return orders[0].id;
}

async function locationFrom(args, ctx) {
  if (args.pincode || args.city) return { pincode: args.pincode, city: args.city };
  if (!userId(ctx)) return {};
  const user = await User.findById(userId(ctx));
  const address = defaultAddress(user);
  if (!address) return {};
  return { pincode: address.pincode, city: address.city };
}

export async function executeTool(name, args, ctx) {
  const started = Date.now();
  try {
    const result = await runTool(name, args || {}, ctx);
    logger.info('agent.tool.success', { tool: name, ms: Date.now() - started });
    return result;
  } catch (error) {
    logger.warn('agent.tool.failure', {
      tool: name,
      ms: Date.now() - started,
      code: error.code || 'TOOL_FAILED',
      message: error.message,
    });
    return failure(error);
  }
}

async function runTool(name, args, ctx) {
  switch (name) {
    case 'searchProducts': {
      const data = await searchProducts({
        query: args.query,
        category: args.category,
        minPrice: args.minPrice,
        maxPrice: args.maxPrice,
        brand: args.brand,
        sortBy: args.sortBy === 'relevance' ? 'rating' : args.sortBy,
        limit: 8,
      });
      const products = data.products.map(forModel);
      await rememberProducts(ctx, products);
      return ok({ total: data.total, products }, {
        type: 'product_results',
        products: data.products.slice(0, 8),
      });
    }
    case 'getProductDetails': {
      const id = productId(args, ctx);
      if (!id) throw new AppError('Which product should I look up?', 400, 'PRODUCT_REQUIRED');
      const product = await getProductForModel(id);
      focus(ctx, product);
      return ok({ product });
    }
    case 'getProductReviews': {
      const id = productId(args, ctx);
      if (!id) throw new AppError('Which product should I look up?', 400, 'PRODUCT_REQUIRED');
      return ok(await getProductReviews(id));
    }
    case 'getRelatedProducts': {
      const id = productId(args, ctx);
      if (!id) throw new AppError('Which product should I look up?', 400, 'PRODUCT_REQUIRED');
      const cards = await getRelatedProducts(id);
      const products = cards.map(forModel);
      await rememberProducts(ctx, products);
      return ok({ products }, { type: 'product_results', products: cards });
    }
    case 'checkProductAvailability': {
      const id = productId(args, ctx);
      if (!id) throw new AppError('Which product should I check?', 400, 'PRODUCT_REQUIRED');
      return ok(await checkProductAvailability(id));
    }
    case 'getCart': {
      await assertOwnsCart(requireUser(ctx), ctx.pageContext?.cartId);
      const cart = await presentCart(requireUser(ctx));
      return ok({ cart }, { type: 'cart_updated', cart });
    }
    case 'addToCart': {
      const id = productId(args, ctx);
      if (!id) throw new AppError('Which product should I add?', 400, 'PRODUCT_REQUIRED');
      const { cart, added } = await addToCart(requireUser(ctx), id, args.quantity || 1);
      focus(ctx, { productId: added.productId, name: added.name });
      return ok({ cart, added }, { type: 'cart_updated', cart });
    }
    case 'removeFromCart': {
      const id = args.productId || ctx.pageContext?.productId;
      if (!id) throw new AppError('Which item should I remove?', 400, 'PRODUCT_REQUIRED');
      const { cart, removed } = await removeFromCart(requireUser(ctx), id);
      return ok({ cart, removed }, { type: 'cart_updated', cart });
    }
    case 'updateCartItemQuantity': {
      if (!args.productId) throw new AppError('Which item should I update?', 400, 'PRODUCT_REQUIRED');
      const cart = await updateCartItemQuantity(requireUser(ctx), args.productId, args.quantity);
      return ok({ cart }, { type: 'cart_updated', cart });
    }
    case 'clearCart': {
      const cart = await clearCart(requireUser(ctx));
      return ok({ cart }, { type: 'cart_updated', cart });
    }
    case 'calculateCartTotal': {
      const cart = await presentCart(requireUser(ctx));
      return ok({
        subtotal: cart.subtotal,
        discount: cart.discount,
        shipping: cart.shipping,
        total: cart.total,
        itemCount: cart.itemCount,
        coupon: cart.coupon,
        couponWarning: cart.couponWarning,
      });
    }
    case 'getOrders': {
      const orders = await getOrders(requireUser(ctx));
      return ok({ orders: orders.map(slimOrder) }, { type: 'orders', orders: orders.map(slimOrder) });
    }
    case 'getOrderDetails': {
      const order = await getOrderDetails(requireUser(ctx), args.orderId);
      return ok({ order: slimOrder(order) }, { type: 'order', order: slimOrder(order) });
    }
    case 'trackOrder':
    case 'getDeliveryStatus': {
      const id = requireUser(ctx);
      const orderId = args.orderId || await latestOrderId(id);
      const order = await trackOrder(id, orderId);
      return ok({
        orderNumber: order.orderNumber,
        status: order.status,
        currentLabel: order.currentLabel,
        currentNote: order.currentNote,
        etaLabel: order.etaLabel,
        trackingId: order.trackingId,
        courier: order.courier,
        timeline: order.timeline,
        address: order.shippingAddress,
      }, { type: 'order', order: slimOrder(order) });
    }
    case 'prepareCancelOrder': {
      const id = requireUser(ctx);
      const orderId = args.orderId || await latestOrderId(id);
      const order = await getOrderDetails(id, orderId);
      if (['shipped', 'out_for_delivery', 'delivered', 'cancelled'].includes(order.status)) {
        throw new AppError(
          `Order ${order.orderNumber} is ${order.status.replaceAll('_', ' ')} and can no longer be cancelled.`,
          409,
          'CANCEL_NOT_ALLOWED',
        );
      }
      const summary = `Cancel order ${order.orderNumber} for ₹${order.total}? It has not shipped yet.`;
      await savePending(id, 'cancel_order', { orderId: order.id }, summary);
      return ok({
        needsConfirmation: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.status,
        message: summary,
      }, {
        type: 'confirmation',
        action: 'cancel_order',
        prompt: summary,
        confirmText: 'Yes, cancel the order',
      });
    }
    case 'cancelOrder': {
      const id = requireUser(ctx);
      const pending = await pendingFor(id, 'cancel_order', ctx.turnStartedAt);
      if (!pending || !isAffirmative(ctx.userMessage)) {
        throw new AppError('Ask the shopper to confirm before cancelling. Call prepareCancelOrder first, then wait for a clear yes.', 409, 'CONFIRMATION_REQUIRED');
      }
      const order = await cancelOrder(id, args.orderId || pending.payload.orderId);
      pending.status = 'confirmed';
      await pending.save();
      return ok({ order: slimOrder(order) }, { type: 'order', order: slimOrder(order) });
    }
    case 'getCheckoutSummary':
    case 'prepareOrder': {
      const id = requireUser(ctx);
      const summary = await getCheckoutSummary(id, {
        paymentMethod: args.paymentMethod || 'UPI',
        express: Boolean(args.express),
      });
      if (name === 'prepareOrder') {
        await savePending(id, 'place_order', {
          addressId: summary.address.id,
          paymentMethod: summary.paymentMethod,
          express: Boolean(args.express),
          total: summary.total,
        }, `Place the order for ₹${summary.total}, arriving by ${summary.etaLabel}?`);
      }
      const payload = {
        needsConfirmation: name === 'prepareOrder',
        total: summary.total,
        subtotal: summary.subtotal,
        discount: summary.discount,
        shipping: summary.shipping,
        etaLabel: summary.etaLabel,
        deliveryMessage: summary.deliveryMessage,
        paymentMethod: summary.paymentMethod,
        paymentNote: summary.paymentNote,
        items: summary.items.map((item) => ({ name: item.name, quantity: item.quantity, lineTotal: item.lineTotal })),
        address: summary.address,
      };
      return ok(payload, name === 'prepareOrder' ? {
        type: 'confirmation',
        action: 'place_order',
        prompt: `Your order total is ₹${summary.total.toLocaleString('en-IN')}. ${summary.deliveryMessage} Place it with ${summary.paymentMethod}?`,
        confirmText: 'Yes, place the order',
      } : null);
    }
    case 'placeOrder': {
      const id = requireUser(ctx);
      const pending = await pendingFor(id, 'place_order', ctx.turnStartedAt);
      if (!pending || !isAffirmative(ctx.userMessage)) {
        throw new AppError('Ask the shopper to confirm the total before placing the order. Call prepareOrder first, then wait for a clear yes.', 409, 'CONFIRMATION_REQUIRED');
      }
      const fresh = await getCheckoutSummary(id, pending.payload);
      if (fresh.total !== pending.payload.total) {
        pending.status = 'cancelled';
        await pending.save();
        throw new AppError(`The total changed to ₹${fresh.total}. Ask the shopper to confirm again.`, 409, 'CONFIRMATION_REQUIRED');
      }
      const order = await placeOrder(id, pending.payload);
      pending.status = 'confirmed';
      await pending.save();
      return ok({
        orderNumber: order.orderNumber,
        status: order.status,
        total: order.total,
        etaLabel: order.etaLabel,
        paymentStatus: order.paymentStatus,
        paymentProvider: order.paymentProvider,
      }, [
        { type: 'cart_updated', cart: await presentCart(id) },
        { type: 'order', order: slimOrder(order) },
        { type: 'navigate', path: `/orders/${order.id}` },
      ]);
    }
    case 'applyCoupon': {
      const cart = await applyCoupon(requireUser(ctx), args.couponCode);
      return ok({ cart }, { type: 'cart_updated', cart });
    }
    case 'removeCoupon': {
      const cart = await removeCoupon(requireUser(ctx));
      return ok({ cart }, { type: 'cart_updated', cart });
    }
    case 'listCoupons':
      return ok({ coupons: await listCoupons() });
    case 'calculateShipping': {
      const id = userId(ctx);
      if (args.productId || ctx.pageContext?.productId) {
        const estimate = await checkDeliveryAvailability({
          productId: args.productId || ctx.pageContext.productId,
          ...(await locationFrom(args, ctx)),
        });
        const fee = args.express ? (estimate.expressAvailable ? 149 : null) : (estimate.available ? 'standard' : null);
        return ok({ ...estimate, expressFee: estimate.expressAvailable ? 149 : null, note: fee === 'standard' ? 'Standard shipping is free above ₹999, otherwise ₹79.' : estimate.message });
      }
      const summary = await getCheckoutSummary(requireUser(ctx), { express: Boolean(args.express) });
      return ok({
        shipping: summary.shipping,
        total: summary.total,
        etaLabel: summary.etaLabel,
        deliveryMessage: summary.deliveryMessage,
      });
    }
    case 'checkDeliveryAvailability':
    case 'estimateDeliveryDate': {
      const id = productId(args, ctx);
      if (!id) throw new AppError('Which product should I check delivery for?', 400, 'PRODUCT_REQUIRED');
      const location = await locationFrom(args, ctx);
      if (!location.pincode && !location.city) {
        throw new AppError('Share a 6-digit pincode so I can check delivery.', 400, 'PINCODE_REQUIRED');
      }
      const estimate = name === 'estimateDeliveryDate'
        ? await estimateDeliveryDate({ productId: id, ...location })
        : await checkDeliveryAvailability({ productId: id, ...location });
      return ok(estimate);
    }
    case 'searchKnowledgeBase': {
      const found = await searchKnowledgeBase(args.query, 4);
      if (!found.matches.length) {
        return ok({
          retrieval: found.retrieval,
          matches: [],
          message: 'No matching policy document was found. Say that you could not find a written policy for this, and do not invent one.',
        });
      }
      return ok({
        retrieval: found.retrieval,
        matches: found.matches.map((match) => ({
          title: match.title,
          category: match.category,
          content: match.content,
        })),
      });
    }
    case 'navigateTo': {
      const path = String(args.path || '').trim();
      if (!PATHS.some((pattern) => pattern.test(path))) {
        throw new AppError('That page is not available.', 400, 'BAD_PATH');
      }
      return ok({ path }, { type: 'navigate', path });
    }
    default:
      throw new AppError(`Unknown tool ${name}.`, 400, 'UNKNOWN_TOOL');
  }
}

function forModel(card) {
  return {
    productId: card.id,
    name: card.name,
    slug: card.slug,
    brand: card.brand,
    category: card.category,
    price: card.price,
    discountPrice: card.discountPrice,
    effectivePrice: card.effectivePrice,
    rating: card.rating,
    reviewCount: card.reviewCount,
    stock: card.stock,
    available: card.available,
    highlights: (card.highlights || []).slice(0, 4),
    tags: card.tags || [],
    cameraQuality: card.cameraQuality || null,
    returnWindowDays: card.returnWindowDays,
    warrantyMonths: card.warrantyMonths,
  };
}

function slimOrder(order) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    total: order.total,
    etaLabel: order.etaLabel,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    items: (order.items || []).map((item) => ({ name: item.name, quantity: item.quantity, lineTotal: item.lineTotal })),
    createdAt: order.createdAt,
  };
}

async function savePending(user, type, payload, summary) {
  await PendingAction.updateMany({ user, type, status: 'pending' }, { status: 'cancelled' });
  await PendingAction.create({
    user,
    type,
    payload,
    summary,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
  });
}

async function pendingFor(user, type, turnStartedAt) {
  return PendingAction.findOne({
    user,
    type,
    status: 'pending',
    expiresAt: { $gt: new Date() },
    createdAt: { $lt: turnStartedAt },
  }).sort({ createdAt: -1 });
}

export { isAffirmative };
