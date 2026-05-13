require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const rateLimit  = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
const mongoose   = require('mongoose');
const morgan     = require('morgan');
const path       = require('path');
const fs         = require('fs');
const MONGO_URI = process.env.MONGO_URI;

// ── Ensure tmp/uploads dirs exist ─────────────────────────────────────────
['../tmp','../uploads'].forEach(d => {
  const p = path.join(__dirname, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

// ── Load routes ────────────────────────────────────────────────────────────
const queryRoutes   = require('./routes/query');
const uploadRoutes  = require('./routes/upload');
const historyRoutes = require('./routes/history');
// const authRoutes    = require('./routes/auth');

// Validate all routes exported correctly
const routes = { queryRoutes, uploadRoutes, historyRoutes};
Object.entries(routes).forEach(([name, r]) => {
  if (typeof r !== 'function' && typeof r !== 'object') {
    throw new Error(`[app.js] ${name} is not a valid Express router (got ${typeof r}). Check its module.exports.`);
  }
});

// ── Express app ────────────────────────────────────────────────────────────
const app        = express();
const httpServer = createServer(app);
const io         = new Server(httpServer, {
  cors: {
    origin : process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET','POST'],
  },
});

// ── Middleware ─────────────────────────────────────────────────────────────
app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin     : process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Rate limiting
app.use('/api/', rateLimit({
  windowMs: 60 * 1000,
  max     : 100,
  message : { error: 'Too many requests — slow down.' },
}));

// Attach socket.io to every request
app.use((req, _res, next) => { req.io = io; next(); });

// ── Routes ─────────────────────────────────────────────────────────────────
// app.use('/api/auth',    authRoutes);
app.use('/api/query',   queryRoutes);
app.use('/api/upload',  uploadRoutes);
app.use('/api/history', historyRoutes);

// ── Health check ───────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({
  status   : 'ok',
  db       : process.env.DB_MODE || 'sqlite',
  timestamp: new Date().toISOString(),
}));

// ── 404 handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// ── Global error handler ───────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[Error]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ── MongoDB (optional) ─────────────────────────────────────────────────────
if (MONGO_URI && MONGO_URI.trim()) {
  mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 10000,
  })
  .then(() => console.log('✅ MongoDB connected — chat history enabled'))
  .catch(err => console.warn('⚠️ MongoDB not connected:', err.message));
} else {
  console.log('ℹ️ MONGO_URI not set — chat history disabled');
}

// ── Socket.io ──────────────────────────────────────────────────────────────
io.on('connection', socket => {
  socket.on('join-session', sessionId => socket.join(sessionId));
  socket.on('disconnect',   ()        => {});
});

// ── Start ──────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT) || 4000;
httpServer.listen(PORT, () => {
  console.log(`🚀 DataMind backend running on http://localhost:${PORT}`);
  console.log(`   DB_MODE : ${(process.env.DB_MODE || 'sqlite').toUpperCase()}`);
  console.log(`   GEMINI  : ${process.env.GEMINI_API_KEY ? '✅ configured' : '⚠️  not set (demo mode)'}`);
});

module.exports = { app, io };

