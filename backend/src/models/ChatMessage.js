const mongoose = require('mongoose');

const ChatMessageSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, index: true },
  userId:    { type: String, default: 'anonymous' },
  userMessage: { type: String, required: true },
  language:  { type: String, default: 'en' },
  sqlGenerated: String,
  charts:    [{ type: String, title: String, xKey: String, yKeys: [String], description: String }],
  insights:  [String],
  summary:   String,
  rowCount:  Number,
  dataSource: { type: String, default: 'demo' },
  inputType: { type: String, enum: ['text', 'voice'], default: 'text' },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

ChatMessageSchema.index({ sessionId: 1, createdAt: -1 });

module.exports = mongoose.model('ChatMessage', ChatMessageSchema);
