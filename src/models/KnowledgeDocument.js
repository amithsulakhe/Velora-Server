import mongoose from 'mongoose';

const knowledgeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  category: { type: String, required: true, index: true },
  content: { type: String, required: true },
  tags: { type: [String], default: [] },
  embedding: { type: [Number], default: undefined, select: false },
  embeddingModel: { type: String, default: null },
}, { timestamps: true });

knowledgeSchema.index({ title: 'text', content: 'text', tags: 'text' });

export const KnowledgeDocument = mongoose.model('KnowledgeDocument', knowledgeSchema);
