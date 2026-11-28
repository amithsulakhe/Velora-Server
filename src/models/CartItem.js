import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema({
  cart: { type: mongoose.Schema.Types.ObjectId, ref: 'Cart', required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1, max: 10 },
}, { timestamps: true });

cartItemSchema.index({ cart: 1, product: 1 }, { unique: true });

export const CartItem = mongoose.model('CartItem', cartItemSchema);
