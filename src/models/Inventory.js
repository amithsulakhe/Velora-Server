import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, unique: true },
  sku: { type: String, required: true },
  warehouse: { type: String, default: 'BLR-1' },
  quantity: { type: Number, required: true },
  reserved: { type: Number, default: 0 },
}, { timestamps: true });

export const Inventory = mongoose.model('Inventory', inventorySchema);
