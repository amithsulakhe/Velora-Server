import bcrypt from 'bcryptjs';
import { loadEnv } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { Cart } from '../models/Cart.js';
import { CartItem } from '../models/CartItem.js';
import { Category } from '../models/Category.js';
import { Conversation } from '../models/Conversation.js';
import { Coupon } from '../models/Coupon.js';
import { Delivery } from '../models/Delivery.js';
import { Inventory } from '../models/Inventory.js';
import { KnowledgeDocument } from '../models/KnowledgeDocument.js';
import { Message } from '../models/Message.js';
import { Order } from '../models/Order.js';
import { OrderItem } from '../models/OrderItem.js';
import { PendingAction } from '../models/PendingAction.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { logger } from '../utils/logger.js';
import { embedTexts, hasEmbeddingKey } from '../rag/embeddings.js';
import {
  categorySeeds,
  couponSeeds,
  deliverySeeds,
  photosFor,
  productSeeds,
  specificationsFor,
} from './catalog.js';
import { knowledgeSeeds } from './knowledge.js';
import { seedBulkProducts } from './bulk.js';

loadEnv();

const authors = ['Aarav Shah', 'Meera Iyer', 'Rohan Patel', 'Sara D\'souza', 'Imran Qureshi', 'Neha Varma', 'Kabir Lal', 'Ananya Rao'];

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function reviewsFor(product, index) {
  const custom = {
    'iphone-17': [
      ['The camera is the reason I switched', 'Daylight and indoor shots are the best I have had from a phone. Battery easily gets me through a work day in Bengaluru.'],
      ['Premium, and the return window is short', 'Build is excellent. I read the 7-day return window before buying, which is worth knowing.'],
    ],
    'pixel-9a': [
      ['Bought it for my father', 'Large text, a calm interface, and the camera is genuinely excellent for the price. He stopped borrowing my phone.'],
      ['Night photos surprised me', 'Street lights and restaurant shots look clean. The battery lasts a full day of calls and WhatsApp.'],
    ],
    'hp-victus-16': [
      ['Solid 1080p gaming', 'Plays the games I actually run without sounding like a turbine. The 144Hz screen is the right call at this price.'],
    ],
    'boat-airdopes-181': [
      ['Fine for the commute', 'They are inexpensive, the case is small, and calls are acceptable. Not in the same league as the Sony pair I also own.'],
    ],
  };
  const handwritten = custom[product.slug] || [];
  const generated = [
    [`Happy with the ${product.brand}`, `${product.highlights[0]}. It matches the Velora listing and arrived packed properly.`],
    ['Good, with one caveat', 'I would have liked a longer return window, but the product itself is what the specifications promised.'],
  ];
  const rows = [...handwritten, ...generated].slice(0, product.slug === 'fire-boltt-invincible' ? 1 : 3);
  return rows.map((row, rowIndex) => ({
    authorName: authors[(index + rowIndex) % authors.length],
    rating: Math.max(3, Math.min(5, 5 - (rowIndex === rows.length - 1 ? 1 : 0))),
    title: row[0],
    body: row[1],
  }));
}

const step = (name) => logger.info('seed.step', { name });

async function seedCatalog() {
  step('clearing collections');
  await Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    Review.deleteMany({}),
    Inventory.deleteMany({}),
    Coupon.deleteMany({}),
    Delivery.deleteMany({}),
    CartItem.deleteMany({}),
    Cart.deleteMany({}),
    OrderItem.deleteMany({}),
    Order.deleteMany({}),
    PendingAction.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
  ]);

  // Atlas is a network hop away, so everything below is built in memory and written in bulk.
  step('inserting categories');
  const categoryDocs = await Category.insertMany(
    categorySeeds.map(([name, slug, description]) => ({ name, slug, description })),
  );
  const categories = Object.fromEntries(categoryDocs.map((category) => [category.slug, category._id]));

  const reviewRows = [];
  const inventoryRows = [];
  const productDocs = productSeeds.map((seed, index) => {
    const reviewDocs = reviewsFor(seed, index);
    const rating = reviewDocs.reduce((sum, review) => sum + review.rating, 0) / reviewDocs.length;
    const product = new Product({
      name: seed.name,
      slug: seed.slug,
      description: `${seed.name} from ${seed.brand}. ${seed.highlights.join('. ')}. Sold by Velora with the warranty and return window shown on this page.`,
      brand: seed.brand,
      category: categories[seed.category],
      categorySlug: seed.category,
      price: seed.price,
      discountPrice: seed.discountPrice,
      images: photosFor(seed.category, index),
      highlights: seed.highlights,
      specifications: specificationsFor(seed),
      stock: seed.stock,
      tags: seed.tags,
      warrantyMonths: seed.warrantyMonths,
      returnWindowDays: seed.returnWindowDays,
      isLargeItem: seed.large,
      rating: Math.round(rating * 10) / 10,
      reviewCount: reviewDocs.length,
    });
    reviewDocs.forEach((review) => reviewRows.push({ ...review, product: product._id }));
    inventoryRows.push({
      product: product._id,
      sku: `VL-${seed.slug}`.slice(0, 40),
      quantity: seed.stock,
      warehouse: 'BLR-1',
    });
    return product;
  });

  step('inserting products');
  await Product.insertMany(productDocs);
  step('inserting reviews, inventory, coupons, delivery');
  await Promise.all([
    Review.insertMany(reviewRows),
    Inventory.insertMany(inventoryRows),
    Coupon.insertMany(couponSeeds.map((coupon) => ({ ...coupon, active: true }))),
    Delivery.insertMany(deliverySeeds),
  ]);
  const bySlug = Object.fromEntries(productDocs.map((product) => [product.slug, product]));

  step('creating demo user, cart and orders');
  const passwordHash = await bcrypt.hash('Demo@12345', 10);
  let demo = await User.findOne({ email: 'demo@example.com' });
  if (!demo) {
    demo = new User({ name: 'Demo Shopper', email: 'demo@example.com', passwordHash });
  } else {
    demo.name = 'Demo Shopper';
    demo.passwordHash = passwordHash;
    demo.addresses = [];
  }
  demo.passwordHash = passwordHash;
  demo.addresses.push({
    name: 'Demo Shopper',
    phone: '9845012345',
    line1: '221 Residency Road',
    line2: 'Shanthala Nagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    isDefault: true,
  });
  await demo.save();

  const cart = await Cart.create({ user: demo._id });
  await CartItem.create({ cart: cart._id, product: bySlug['boat-airdopes-181']._id, quantity: 1 });

  await createHistoricalOrder(demo, {
    slug: 'apple-watch-series-11',
    products: bySlug,
    status: 'shipped',
    createdAt: daysAgo(0.1),
    etaDays: 1,
    paymentMethod: 'UPI',
    paymentStatus: 'paid',
    courier: 'BlueDart',
    trackingId: 'VLTRACK83921',
    timeline: [
      ['placed', 'Order placed', 'We received your order.'],
      ['confirmed', 'Confirmed', 'Simulated payment recorded.'],
      ['packed', 'Packed', 'Packed at the Bengaluru warehouse.'],
      ['shipped', 'Shipped', 'Handed to BlueDart. Tracking VLTRACK83921.'],
    ],
  });

  await createHistoricalOrder(demo, {
    slug: 'nike-revolution-7',
    products: bySlug,
    status: 'confirmed',
    createdAt: daysAgo(1),
    etaDays: 3,
    paymentMethod: 'COD',
    paymentStatus: 'cod_pending',
    timeline: [
      ['placed', 'Order placed', 'We received your order.'],
      ['confirmed', 'Confirmed', 'Cash on delivery selected. You can still cancel this order.'],
    ],
  });

  await createHistoricalOrder(demo, {
    slug: 'sony-wh-1000xm6',
    products: bySlug,
    status: 'delivered',
    createdAt: daysAgo(18),
    etaDays: -12,
    paymentMethod: 'UPI',
    paymentStatus: 'paid',
    courier: 'Delhivery',
    trackingId: 'VLTRACK22018',
    timeline: [
      ['placed', 'Order placed', 'We received your order.'],
      ['shipped', 'Shipped', 'Left the Bengaluru warehouse.'],
      ['delivered', 'Delivered', 'Delivered to Residency Road.'],
    ],
  });

  logger.info('seed.catalog', { products: productSeeds.length, user: demo.email });
}

async function createHistoricalOrder(user, input) {
  const product = input.products[input.slug];
  const unit = product.discountPrice || product.price;
  const shipping = unit >= 999 ? 0 : 79;
  const order = await Order.create({
    user: user._id,
    orderNumber: `VL${Math.floor(100000 + Math.random() * 900000)}`,
    status: input.status,
    shippingAddress: {
      name: 'Demo Shopper',
      phone: '9845012345',
      line1: '221 Residency Road',
      line2: 'Shanthala Nagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
    },
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    paymentProvider: 'simulated',
    paymentReference: input.paymentStatus === 'paid' ? `sim_seed_${product.slug}` : null,
    subtotal: unit,
    discount: 0,
    shipping,
    total: unit + shipping,
    estimatedDelivery: daysAgo(-input.etaDays),
    trackingId: input.trackingId || null,
    courier: input.courier || null,
    timeline: input.timeline.map(([status, label, note], index) => ({
      status,
      label,
      note,
      at: new Date(input.createdAt.getTime() + index * 60 * 60 * 1000),
    })),
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  });
  const item = await OrderItem.create({
    order: order._id,
    product: product._id,
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    image: product.images[0] || '',
    quantity: 1,
    unitPrice: unit,
    lineTotal: unit,
  });
  order.items = [item._id];
  await order.save();
  await Order.updateOne({ _id: order._id }, { $set: { createdAt: input.createdAt, updatedAt: input.createdAt } });
}

async function seedKnowledge() {
  await KnowledgeDocument.deleteMany({});
  const docs = knowledgeSeeds.map((doc) => ({
    title: doc.title,
    slug: doc.slug,
    category: doc.category,
    content: doc.content,
    tags: doc.tags,
  }));
  if (hasEmbeddingKey()) {
    logger.info('seed.embeddings.start', { documents: docs.length });
    const vectors = await embedTexts(docs.map((doc) => `${doc.title}\n${doc.content}`));
    docs.forEach((doc, index) => {
      doc.embedding = vectors[index];
      doc.embeddingModel = process.env.OPENAI_EMBEDDING_MODEL;
    });
  } else {
    logger.warn('seed.embeddings.skipped', { message: 'OPENAI_API_KEY missing. Keyword retrieval will be used until you re-seed.' });
  }
  await KnowledgeDocument.insertMany(docs);
  logger.info('seed.knowledge', { documents: docs.length, embedded: hasEmbeddingKey() });
}

const productsOnly = process.argv.includes('--products');
const knowledgeOnly = process.argv.includes('--knowledge');
const bulkOnly = process.argv.includes('--bulk');
// SEED_BULK_COUNT=0 skips the generated catalogue. The default adds 5,000 products.
const bulkCount = process.env.SEED_BULK_COUNT === undefined ? 5000 : Number(process.env.SEED_BULK_COUNT) || 0;

await connectDB();
if (bulkOnly) {
  step('adding generated products');
  await seedBulkProducts(bulkCount);
} else {
  if (!knowledgeOnly) {
    await seedCatalog();
    step('adding generated products');
    await seedBulkProducts(bulkCount);
  }
  if (!productsOnly) await seedKnowledge();
}
logger.info('seed.done', {});
process.exit(0);
