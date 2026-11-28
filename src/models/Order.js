import mongoose from 'mongoose';

const timelineSchema = new mongoose.Schema({
  status: String,
  label: String,
  note: String,
  at: { type: Date, default: Date.now },
}, { _id: false });

const addressSchema = new mongoose.Schema({
  name: String,
  phone: String,
  line1: String,
  line2: String,
  city: String,
  state: String,
  pincode: String,
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  orderNumber: { type: String, required: true, unique: true },
  status: {
    type: String,
    enum: ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'placed',
    index: true,
  },
  items: [{ type: mongoose.Schema.Types.ObjectId, ref: 'OrderItem' }],
  shippingAddress: addressSchema,
  paymentMethod: { type: String, enum: ['UPI', 'CARD', 'COD'], required: true },
  paymentStatus: { type: String, enum: ['paid', 'cod_pending', 'failed'], required: true },
  paymentProvider: { type: String, default: 'simulated' },
  paymentReference: { type: String, default: null },
  couponCode: { type: String, default: null },
  subtotal: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  shipping: { type: Number, default: 0 },
  total: { type: Number, required: true },
  estimatedDelivery: { type: Date },
  trackingId: { type: String, default: null },
  courier: { type: String, default: null },
  timeline: { type: [timelineSchema], default: [] },
}, { timestamps: true });

export const Order = mongoose.model('Order', orderSchema);
