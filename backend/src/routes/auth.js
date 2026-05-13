
const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const rateLimit= require('express-rate-limit');
const { createServer } = require('http');
const { Server }       = require('socket.io');
const mongoose = require('mongoose');
const morgan   = require('morgan');
const path     = require('path');
const fs       = require('fs');
require('dotenv').config();

// ── Routes ──────────────────────────────────────────────────────
const authRoutes    = require('./routes/auth');
const queryRoutes   = require('./routes/query');
const uploadRoutes  = require('./routes/upload');
const historyRoutes = require('./routes/history');

const app        = express();
const httpServer = createServer(app);
const io         = new Server(httpServer, {
  cors: {
    origin:  process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

// ── Ensure directories exist ────────────────────────────────────
['tmp', 'uploads'].forEach(dir => {
  const p = path.join(__dirname, '../', dir);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

// ── Middleware ──────────────────────────────────────────────────
app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods:     ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-session-id']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// ── Rate limiting ───────────────────────────────────────────────
app.use('/api/', rateLimit({
  windowMs: 60 * 1000,
  max:      100,
  message:  { error: 'Too many requests, please slow down.' }
}));

// ── Attach socket.io to every request ──────────────────────────
app.use((req, _res, next) => { req.io = io; next(); });

// ── API Routes ──────────────────────────────────────────────────
app.use('/api/auth',    authRoutes);
app.use('/api/query',   queryRoutes);
app.use('/api/upload',  uploadRoutes);
app.use('/api/history', historyRoutes);

// ── Health check ────────────────────────────────────────────────
app.get('/health', (req, res) =>
  res.json({
    status:    'ok',
    timestamp: new Date().toISOString(),
    mongodb:   mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    node:      process.version,
  })
);

// ── MongoDB (optional — app works without it) ───────────────────
const MONGO_URI = process.env.MONGO_URI;
if (MONGO_URI && MONGO_URI.trim()) {
  mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS:         10000,
  })
  .then(() => console.log('✅ MongoDB connected — chat history enabled'))
  .catch(err => console.warn('⚠️  MongoDB not connected (history disabled).\n   To enable: add MONGO_URI to .env\n   Free cloud DB: https://cloud.mongodb.com\n   Error:', err.message));
} else {
  console.log('ℹ️  MONGO_URI not set — chat history disabled (app still works)');
}

// ── Socket.io ───────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);
  socket.on('join-session', (sid) => {
    socket.join(sid);
    console.log(`  ↳ Joined session room: ${sid}`);
  });
  socket.on('disconnect', () =>
    console.log('🔌 Client disconnected:', socket.id)
  );
});

// ── Global error handler ────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[Global Error]', err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// ── 404 fallback ─────────────────────────────────────────────────
app.use((req, res) =>
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` })
);

// ── Start ────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`\n🚀 DataMind backend running on http://localhost:${PORT}`);
  console.log(`   Frontend: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log(`   Gemini:   ${process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here' ? '✅ API key set' : '⚠️  No key — demo mode'}`);
});

module.exports = { app, io };