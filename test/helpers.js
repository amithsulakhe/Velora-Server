import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { Category } from '../src/models/Category.js';
import { Coupon } from '../src/models/Coupon.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';

export async function startDb() {
  process.env.JWT_SECRET = 'test-secret';
  process.env.EMBEDDED_MONGO = 'false';
  process.env.NODE_ENV = 'test';
  const server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());
  return server;
}

export async function stopDb(server) {
  await mongoose.disconnect();
  if (server) await server.stop();
}

export async function makeShopper(name, email) {
  const user = await User.create({
    name,
    email,
    passwordHash: 'not-used',
    addresses: [{
      name,
      phone: '9845012345',
      line1: '221 Residency Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      isDefault: true,
    }],
  });
  return user;
}

export async function makeProduct(overrides = {}) {
  let category = await Category.findOne({ slug: overrides.categorySlug || 'mobiles' });
  if (!category) {
    category = await Category.create({
      name: 'Mobiles',
      slug: overrides.categorySlug || 'mobiles',
      description: 'Phones',
    });
  }
  return Product.create({
    name: 'Apple iPhone 17',
    slug: `iphone-17-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    description: 'Flagship phone',
    brand: 'Apple',
    category: category._id,
    categorySlug: category.slug,
    price: 89900,
    discountPrice: 84900,
    images: [],
    highlights: ['Excellent camera'],
    specifications: [{ key: 'Camera quality', value: 'Excellent' }],
    stock: 8,
    tags: ['phone', 'camera'],
    warrantyMonths: 12,
    returnWindowDays: 7,
    ...overrides,
    category: category._id,
    categorySlug: category.slug,
  });
}

export async function makeCoupon() {
  return Coupon.create({
    code: 'SAVE10',
    description: '10% off',
    type: 'percent',
    value: 10,
    minOrder: 999,
    maxDiscount: 5000,
    active: true,
  });
}
