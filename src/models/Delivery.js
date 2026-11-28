import mongoose from 'mongoose';

const deliverySchema = new mongoose.Schema({
  pincode: { type: String, required: true, unique: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  serviceable: { type: Boolean, default: true },
  standardDays: { type: Number, required: true },
  expressAvailable: { type: Boolean, default: false },
  expressDays: { type: Number, default: null },
  codAvailable: { type: Boolean, default: true },
}, { timestamps: true });

export const Delivery = mongoose.model('Delivery', deliverySchema);
