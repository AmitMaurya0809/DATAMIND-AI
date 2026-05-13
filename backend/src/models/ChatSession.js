const mongoose = require('mongoose');

const ChatSessionSchema = new mongoose.Schema({
  sessionId:   { type: String, required: true, unique: true, index: true },
  userId:      { type: String, default: 'anonymous' },
  title:       { type: String, default: 'New Dashboard' },
  dataSource:  { type: String, default: 'demo' },
  csvFilename: String,
  messageCount:{ type: Number, default: 0 },
  lastActivity:{ type: Date, default: Date.now },
  createdAt:   { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('ChatSession', ChatSessionSchema);
