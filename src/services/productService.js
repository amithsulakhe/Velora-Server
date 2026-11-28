import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { AppError } from '../utils/errors.js';
import { clampInt, isObjectId } from '../utils/ids.js';
import { presentProduct, presentProductForModel } from './presenters.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findProduct(idOrSlug) {
  if (!idOrSlug) throw new AppError("I couldn't find that product.", 404, 'PRODUCT_NOT_FOUND');
  const query = isObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: String(idOrSlug).toLowerCase() };
  const product = await Product.findOne(query);
  if (!product) throw new AppError("I couldn't find that product.", 404, 'PRODUCT_NOT_FOUND');
  return product;
}

export async function listCategories() {
  const categories = await Category.find().sort({ name: 1 }).lean();
  return categories.map((category) => ({
    id: String(category._id),
    name: category.name,
    slug: category.slug,
    description: category.description,
  }));
}

const SORTS = {
  rating: { available: -1, rating: -1, reviewCount: -1, _id: 1 },
  price_asc: { effectivePrice: 1, _id: 1 },
  price_desc: { effectivePrice: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
  discount: { discountPercent: -1, rating: -1, _id: 1 },
};

// List cards need one image and a few fields. Skipping the heavy ones keeps pages small.
const CARD_PROJECTION = {
  description: 0, specifications: 0, highlights: 0, tags: 0, images: { $slice: 1 },
};

const STOP_WORDS = new Set(['me', 'the', 'a', 'an', 'for', 'with', 'under', 'below', 'above', 'over', 'show', 'find', 'good', 'best', 'my', 'please', 'in', 'to', 'of', 'and', 'or']);

const finite = (value) => (
  value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null
);
const truthy = (value) => value === true || value === 'true' || value === '1' || value === 1;

function textClauses(text) {
  const tokens = String(text)
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
  const needles = tokens.length ? tokens : [String(text).toLowerCase()];
  return needles.map((token) => {
    const forms = new Set([token]);
    if (token.endsWith('s') && token.length > 3) forms.add(token.slice(0, -1));
    else forms.add(`${token}s`);
    const ors = [];
    for (const form of forms) {
      const pattern = new RegExp(escapeRegex(form), 'i');
      ors.push({ name: pattern }, { brand: pattern }, { description: pattern }, { tags: pattern }, { categorySlug: pattern });
    }
    return { $or: ors };
  });
}

/**
 * Filtered, sorted, paged product search.
 * `slim` returns list-card fields only. `skipTotal` skips the count query (pages after the first).
 * `hasMore` comes from fetching one extra row, so it is correct with or without a total.
 */
export async function searchProducts(filters = {}) {
  const limit = clampInt(filters.limit, 1, 60, 8);
  const page = clampInt(filters.page, 1, 1000, 1);
  const query = {};
  const and = [];

  if (filters.category) query.categorySlug = String(filters.category).toLowerCase();
  if (filters.brand) query.brand = new RegExp(`^${escapeRegex(filters.brand)}$`, 'i');
  if (truthy(filters.availableOnly)) query.available = true;
  const min = finite(filters.minPrice);
  const max = finite(filters.maxPrice);
  if (min !== null) and.push({ effectivePrice: { $gte: min } });
  if (max !== null) and.push({ effectivePrice: { $lte: max } });
  if (filters.query) and.push(...textClauses(filters.query));
  if (and.length) query.$and = and;

  const sort = SORTS[filters.sortBy] || SORTS.rating;
  const slim = truthy(filters.slim);
  const wantTotal = !truthy(filters.skipTotal);

  const [rows, total] = await Promise.all([
    Product.find(query, slim ? CARD_PROJECTION : null)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit + 1)
      .lean(),
    wantTotal ? Product.countDocuments(query) : null,
  ]);

  const hasMore = rows.length > limit;
  const products = rows.slice(0, limit).map((row) => presentProduct(row));
  return { products, total, page, limit, hasMore };
}

export async function getProductDetails(idOrSlug) {
  const product = await findProduct(idOrSlug);
  return presentProduct(product, { detail: true });
}

export async function getProductForModel(idOrSlug) {
  const product = await findProduct(idOrSlug);
  return presentProductForModel(product);
}

export async function getProductReviews(idOrSlug, limit = 6) {
  const product = await findProduct(idOrSlug);
  const reviews = await Review.find({ product: product._id })
    .sort({ createdAt: -1 })
    .limit(clampInt(limit, 1, 10, 6))
    .lean();
  return {
    productId: String(product._id),
    productName: product.name,
    rating: product.rating,
    reviewCount: product.reviewCount,
    reviews: reviews.map((review) => ({
      id: String(review._id),
      authorName: review.authorName,
      rating: review.rating,
      title: review.title,
      body: review.body,
      createdAt: review.createdAt,
    })),
  };
}

export async function getRelatedProducts(idOrSlug, limit = 4) {
  const product = await findProduct(idOrSlug);
  const related = await Product.find({
    category: product.category,
    _id: { $ne: product._id },
    available: true,
  }).sort({ rating: -1, reviewCount: -1, _id: 1 }).limit(clampInt(limit, 1, 8, 4)).lean();
  return related.map((item) => presentProduct(item));
}

export async function checkProductAvailability(idOrSlug) {
  const product = await findProduct(idOrSlug);
  return {
    productId: String(product._id),
    name: product.name,
    stock: product.stock,
    available: product.stock > 0,
  };
}

export async function requirePurchasable(idOrSlug, quantity) {
  const product = await findProduct(idOrSlug);
  if (product.stock < quantity) {
    if (product.stock <= 0) {
      throw new AppError("I couldn't add this item because it is currently out of stock.", 409, 'OUT_OF_STOCK');
    }
    throw new AppError(`Only ${product.stock} units of ${product.name} are in stock.`, 409, 'INSUFFICIENT_STOCK');
  }
  return product;
}
