import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, default: '' },
  blocks: { type: [mongoose.Schema.Types.Mixed], default: [] },
  toolCalls: { type: [mongoose.Schema.Types.Mixed], default: [] },
  toolResults: { type: [mongoose.Schema.Types.Mixed], default: [] },
  durationMs: { type: Number, default: null },
}, { timestamps: true });

export const Message = mongoose.model('Message', messageSchema);
