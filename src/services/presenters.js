import { unitPrice } from './pricing.js';

export function presentProduct(product, { detail = false } = {}) {
  if (!product) return null;
  const doc = product.toObject ? product.toObject() : product;
  const camera = (doc.specifications || []).find((spec) => /camera quality/i.test(spec.key));
  const card = {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    brand: doc.brand,
    category: doc.categorySlug,
    price: doc.price,
    discountPrice: doc.discountPrice,
    effectivePrice: doc.effectivePrice || unitPrice(doc),
    rating: doc.rating,
    reviewCount: doc.reviewCount,
    stock: doc.stock,
    available: doc.stock > 0,
    images: doc.images || [],
    image: (doc.images && doc.images[0]) || '',
    highlights: doc.highlights || [],
    tags: doc.tags || [],
    warrantyMonths: doc.warrantyMonths,
    returnWindowDays: doc.returnWindowDays,
    isLargeItem: doc.isLargeItem,
    cameraQuality: camera?.value || doc.cameraQuality || null,
  };
  if (detail) {
    card.description = doc.description;
    card.specifications = doc.specifications || [];
  }
  return card;
}

export function presentProductForModel(product) {
  const card = presentProduct(product, { detail: true });
  if (!card) return null;
  const camera = (card.specifications || []).find((spec) => /camera quality/i.test(spec.key));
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
    tags: card.tags,
    returnWindowDays: card.returnWindowDays,
    warrantyMonths: card.warrantyMonths,
    cameraQuality: card.cameraQuality || camera?.value || null,
    specifications: (card.specifications || []).slice(0, 12),
    description: (card.description || '').slice(0, 500),
  };
}

export function presentAddress(address) {
  if (!address) return null;
  return {
    id: String(address._id),
    name: address.name,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2 || '',
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    isDefault: Boolean(address.isDefault),
  };
}
