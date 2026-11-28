import mongoose from 'mongoose';

const specSchema = new mongoose.Schema({
  key: String,
  value: String,
}, { _id: false });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  brand: { type: String, required: true, index: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  categorySlug: { type: String, required: true, index: true },
  price: { type: Number, required: true },
  discountPrice: { type: Number, default: null },
  effectivePrice: { type: Number, required: true, index: true },
  images: { type: [String], default: [] },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  specifications: { type: [specSchema], default: [] },
  highlights: { type: [String], default: [] },
  stock: { type: Number, default: 0 },
  available: { type: Boolean, default: true, index: true },
  tags: { type: [String], default: [], index: true },
  warrantyMonths: { type: Number, default: 0 },
  returnWindowDays: { type: Number, default: 7 },
  isLargeItem: { type: Boolean, default: false },
  discountPercent: { type: Number, default: 0 },
  generated: { type: Boolean, default: false },
}, { timestamps: true });

productSchema.index({ name: 'text', brand: 'text', description: 'text', tags: 'text' });

// Every list sort ends in _id, so paging through thousands of rows with equal ratings is stable.
productSchema.index({ available: -1, rating: -1, reviewCount: -1, _id: 1 });
productSchema.index({ categorySlug: 1, available: -1, rating: -1, reviewCount: -1, _id: 1 });
productSchema.index({ effectivePrice: 1, _id: 1 });
productSchema.index({ createdAt: -1, _id: 1 });
productSchema.index({ discountPercent: -1, _id: 1 });

export function discountPercentOf(price, effectivePrice) {
  return price > 0 && effectivePrice < price ? Math.round(((price - effectivePrice) / price) * 100) : 0;
}

productSchema.pre('validate', function setEffective() {
  const discounted = this.discountPrice && this.discountPrice < this.price;
  this.effectivePrice = discounted ? this.discountPrice : this.price;
  this.available = this.stock > 0;
  this.discountPercent = discountPercentOf(this.price, this.effectivePrice);
});

export const Product = mongoose.model('Product', productSchema);
