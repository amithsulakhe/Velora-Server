import mongoose from 'mongoose';

const cartSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  couponCode: { type: String, default: null },
}, { timestamps: true });

export const Cart = mongoose.model('Cart', cartSchema);
