import { Inventory } from '../models/Inventory.js';
import { Order } from '../models/Order.js';
import { OrderItem } from '../models/OrderItem.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/errors.js';
import { isObjectId } from '../utils/ids.js';
import { formatDate } from '../utils/money.js';
import { presentCart, clearCart } from './cartService.js';
import { findCoupon } from './couponService.js';
import { checkDeliveryAvailability } from './deliveryService.js';
import { charge } from './paymentService.js';
import { summarize } from './pricing.js';
import { getAddress } from './userService.js';

const CANCELLABLE = new Set(['placed', 'confirmed', 'packed']);

function orderNumber() {
  return `VL${Math.floor(100000 + Math.random() * 900000)}`;
}

async function presentOrder(order) {
  const items = await OrderItem.find({ order: order._id }).lean();
  return {
    id: String(order._id),
    orderNumber: order.orderNumber,
    status: order.status,
    items: items.map((item) => ({
      productId: String(item.product),
      name: item.name,
      slug: item.slug,
      brand: item.brand,
      image: item.image,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    })),
    shippingAddress: order.shippingAddress,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentProvider: order.paymentProvider,
    couponCode: order.couponCode,
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping,
    total: order.total,
    estimatedDelivery: order.estimatedDelivery,
    etaLabel: formatDate(order.estimatedDelivery),
    trackingId: order.trackingId,
    courier: order.courier,
    timeline: order.timeline || [],
    createdAt: order.createdAt,
  };
}

async function ownedOrder(userId, orderId) {
  if (!userId) throw new AppError('Please log in to view your orders.', 401, 'AUTH_REQUIRED');
  if (!isObjectId(String(orderId || ''))) {
    throw new AppError("I couldn't find that order.", 404, 'ORDER_NOT_FOUND');
  }
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) throw new AppError("I couldn't find that order.", 404, 'ORDER_NOT_FOUND');
  return order;
}

export async function getOrders(userId) {
  if (!userId) throw new AppError('Please log in to view your orders.', 401, 'AUTH_REQUIRED');
  const orders = await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(20);
  return Promise.all(orders.map(presentOrder));
}

export async function getOrderDetails(userId, orderId) {
  const order = await ownedOrder(userId, orderId);
  return presentOrder(order);
}

async function cartLines(userId) {
  const cart = await presentCart(userId);
  if (!cart.items.length) throw new AppError('Your cart is empty.', 400, 'CART_EMPTY');
  return cart;
}

export async function getCheckoutSummary(userId, { addressId, paymentMethod = 'UPI', express = false } = {}) {
  const cart = await cartLines(userId);
  const address = await getAddress(userId, addressId);
  const deliveries = [];
  for (const item of cart.items) {
    deliveries.push(await checkDeliveryAvailability({
      productId: item.productId,
      pincode: address.pincode,
    }));
  }
  const blocked = deliveries.find((entry) => !entry.available);
  if (blocked) throw new AppError(blocked.message, 400, 'DELIVERY_UNAVAILABLE');
  const slowest = deliveries.reduce((max, entry) => (entry.days > max.days ? entry : max), deliveries[0]);
  const coupon = cart.coupon?.code ? await findCoupon(cart.coupon.code) : null;
  const lines = cart.items.map((item) => ({ unitPrice: item.unitPrice, quantity: item.quantity }));
  const expressAllowed = deliveries.every((entry) => entry.expressAvailable);
  const shipping = express
    ? 149
    : (cart.subtotal >= 999 ? 0 : 79);
  if (express && !expressAllowed) {
    throw new AppError('Express delivery is not available for every item in your cart.', 400, 'NO_EXPRESS');
  }
  const totals = summarize({ lines, coupon, shipping });
  return {
    cartId: cart.id,
    items: cart.items,
    address: {
      id: String(address._id),
      name: address.name,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2 || '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
    },
    paymentMethod,
    coupon: cart.coupon,
    ...totals,
    estimatedDelivery: slowest.eta,
    etaLabel: slowest.etaLabel,
    canDeliverTomorrow: deliveries.every((entry) => entry.canDeliverTomorrow),
    deliveryMessage: `Delivery to ${address.city} ${address.pincode} is expected by ${slowest.etaLabel}.`,
    paymentNote: 'Payment is simulated. No real charge is made.',
  };
}

async function decrementStock(lines) {
  const done = [];
  try {
    for (const line of lines) {
      const updated = await Product.findOneAndUpdate(
        { _id: line.productId, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity } },
        { new: true },
      );
      if (!updated) {
        throw new AppError(`${line.name} is no longer available in the quantity you wanted.`, 409, 'OUT_OF_STOCK');
      }
      updated.available = updated.stock > 0;
      await updated.save();
      await Inventory.updateOne({ product: line.productId }, { $inc: { quantity: -line.quantity } });
      done.push(line);
    }
  } catch (error) {
    for (const line of done) {
      await Product.updateOne({ _id: line.productId }, { $inc: { stock: line.quantity }, $set: { available: true } });
      await Inventory.updateOne({ product: line.productId }, { $inc: { quantity: line.quantity } });
    }
    throw error;
  }
}

export async function placeOrder(userId, { addressId, paymentMethod, express = false }) {
  const summary = await getCheckoutSummary(userId, { addressId, paymentMethod, express });
  await decrementStock(summary.items);
  let payment;
  try {
    payment = await charge({ method: summary.paymentMethod, amount: summary.total });
  } catch (error) {
    for (const line of summary.items) {
      await Product.updateOne({ _id: line.productId }, { $inc: { stock: line.quantity }, $set: { available: true } });
      await Inventory.updateOne({ product: line.productId }, { $inc: { quantity: line.quantity } });
    }
    throw error;
  }

  let number = orderNumber();
  while (await Order.exists({ orderNumber: number })) number = orderNumber();
  const order = await Order.create({
    user: userId,
    orderNumber: number,
    status: 'confirmed',
    shippingAddress: summary.address,
    paymentMethod: payment.method,
    paymentStatus: payment.status,
    paymentProvider: payment.provider,
    paymentReference: payment.transactionId,
    couponCode: summary.coupon?.code || null,
    subtotal: summary.subtotal,
    discount: summary.discount,
    shipping: summary.shipping,
    total: summary.total,
    estimatedDelivery: summary.estimatedDelivery,
    timeline: [
      { status: 'placed', label: 'Order placed', note: 'We received your order.', at: new Date() },
      { status: 'confirmed', label: 'Confirmed', note: payment.status === 'paid' ? 'Simulated payment recorded.' : 'Cash on delivery selected.', at: new Date() },
    ],
  });
  const itemDocs = await OrderItem.insertMany(summary.items.map((item) => ({
    order: order._id,
    product: item.productId,
    name: item.name,
    slug: item.slug,
    brand: item.brand,
    image: item.image,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    lineTotal: item.lineTotal,
  })));
  order.items = itemDocs.map((item) => item._id);
  await order.save();
  await clearCart(userId);
  return presentOrder(order);
}

export async function cancelOrder(userId, orderId) {
  const order = await ownedOrder(userId, orderId);
  if (!CANCELLABLE.has(order.status)) {
    throw new AppError(
      `Order ${order.orderNumber} is ${order.status.replaceAll('_', ' ')} and can no longer be cancelled. You can review the return policy after delivery.`,
      409,
      'CANCEL_NOT_ALLOWED',
    );
  }
  const items = await OrderItem.find({ order: order._id });
  for (const item of items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity }, $set: { available: true } });
    await Inventory.updateOne({ product: item.product }, { $inc: { quantity: item.quantity } });
  }
  order.status = 'cancelled';
  order.timeline.push({
    status: 'cancelled',
    label: 'Cancelled',
    note: 'The order was cancelled and stock was returned.',
    at: new Date(),
  });
  await order.save();
  return presentOrder(order);
}

export async function trackOrder(userId, orderId) {
  const order = await ownedOrder(userId, orderId);
  const view = await presentOrder(order);
  const latest = [...(view.timeline || [])].sort((a, b) => new Date(a.at) - new Date(b.at)).at(-1);
  return {
    ...view,
    currentLabel: latest?.label || view.status,
    currentNote: latest?.note || '',
  };
}
