import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  guestKey: { type: String, default: null, index: true },
  title: { type: String, default: 'Shopping chat' },
  workingMemory: {
    lastResults: { type: [mongoose.Schema.Types.Mixed], default: [] },
    lastFocusedProductId: { type: String, default: null },
    lastFocusedName: { type: String, default: null },
  },
}, { timestamps: true });

export const Conversation = mongoose.model('Conversation', conversationSchema);
