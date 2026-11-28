import mongoose from 'mongoose';

const pendingActionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['place_order', 'cancel_order'], required: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
  summary: { type: String, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });

export const PendingAction = mongoose.model('PendingAction', pendingActionSchema);
