const express = require('express');
const router = express.Router();
const ChatMessage = require('../models/ChatMessage');
const ChatSession = require('../models/ChatSession');
const mongoose = require('mongoose');

const isConnected = () => mongoose.connection.readyState === 1;

router.get('/sessions', async (req, res) => {
  if (!isConnected()) return res.json({ sessions: [] });
  try {
    const sessions = await ChatSession.find().sort({ lastActivity: -1 }).limit(20).lean();
    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sessions/:sessionId', async (req, res) => {
  if (!isConnected()) return res.json({ messages: [] });
  try {
    const messages = await ChatMessage.find({ sessionId: req.params.sessionId })
      .sort({ createdAt: 1 }).limit(50).lean();
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/sessions/:sessionId', async (req, res) => {
  if (!isConnected()) return res.json({ success: true });
  try {
    await ChatMessage.deleteMany({ sessionId: req.params.sessionId });
    await ChatSession.deleteOne({ sessionId: req.params.sessionId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
