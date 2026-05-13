// backend/src/routes/upload.js
// Uses sql.js (pure JS SQLite) — works on Node 24 + Windows with NO build tools.
// Also handles bplist-wrapped Safari CSV exports automatically.

const express  = require('express');
const multer   = require('multer');
const csv      = require('csv-parser');
const path     = require('path');
const fs       = require('fs');
const { Readable }       = require('stream');
const { clearSessionDb, createSessionDb } = require('../services/sqlService');

const router = express.Router();

const upload = multer({
  dest: path.join(__dirname, '../../uploads/'),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = file.mimetype === 'text/csv'
            || file.originalname.toLowerCase().endsWith('.csv');
    cb(null, ok ? true : new Error('Only CSV files are allowed'));
  }
});

// ── Strip Apple bplist wrapper (Safari "Save As" wraps CSV in binary plist) ─
function extractCSVBytes(buf) {
  if (buf.slice(0, 6).toString('ascii') !== 'bplist') return buf;
  // Scan for first byte sequence that looks like a CSV header line
  for (let i = 0; i < Math.min(buf.length - 20, 3000); i++) {
    const b = buf[i];
    if (b >= 0x41 && b <= 0x7A) {             // starts with a letter
      const slice = buf.slice(i, i + 600).toString('utf8');
      if (/^[a-zA-Z_][a-zA-Z0-9_ ]*,/.test(slice)) {
        console.log(`[Upload] bplist wrapper detected — CSV starts at byte ${i}`);
        return buf.slice(i);
      }
    }
  }
  return buf; // fallback: return as-is
}

// ── Parse CSV bytes → { rows, headers } ──────────────────────────────────
function parseCSV(buffer) {
  return new Promise((resolve, reject) => {
    const rows = [];
    let headers = [];
    Readable.from(buffer.toString('utf8'))
      .pipe(csv({ mapHeaders: ({ header }) => header.trim() }))
      .on('headers', h => { headers = h.map(x => x.trim()).filter(Boolean); })
      .on('data',    r => { if (rows.length < 15000) rows.push(r); })
      .on('error',   e => reject(e))
      .on('end',     () => resolve({ rows, headers }));
  });
}

// ── Detect column type from sample values ─────────────────────────────────
function detectType(headers, rows, header) {
  const vals = rows.slice(0, 50)
    .map(r => (r[header] || '').toString().trim())
    .filter(v => v !== '');
  if (!vals.length) return 'TEXT';
  if (vals.every(v => !isNaN(v))) return 'REAL';
  return 'TEXT';
}

// ── Clean header → safe SQLite column name ────────────────────────────────
function cleanCol(h) {
  return h.replace(/[^a-zA-Z0-9_]/g, '_')
          .replace(/^_+/, '')
          .replace(/_+$/, '')
          .toLowerCase() || 'col';
}

// ── POST /api/upload ──────────────────────────────────────────────────────
router.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const sessionId = req.body.sessionId || require('uuid').v4();

  try {
    // Read raw bytes, strip any bplist wrapper
    const raw    = fs.readFileSync(req.file.path);
    const clean  = extractCSVBytes(raw);
    fs.unlink(req.file.path, () => {});  // cleanup temp file immediately

    // Parse CSV
    const { rows, headers } = await parseCSV(clean);

    if (!rows.length || !headers.length) {
      return res.status(400).json({ error: 'CSV is empty or has no valid headers' });
    }

    // Build clean column names + detect types
    const cleanHeaders = headers.map(cleanCol);
    const colTypes     = headers.map(h => detectType(headers, rows, h));

    // Remove any previous session DB from memory
    clearSessionDb(sessionId);

    // Create in-memory sql.js database for this session
    await createSessionDb(sessionId, headers, cleanHeaders, rows, colTypes);

    // Build readable schema string for frontend display
    const schemaPreview = headers.map((h, i) =>
      `${cleanHeaders[i]} (${colTypes[i]})`
    ).join(' · ');

    console.log(`[Upload] ✅ ${req.file.originalname} → ${rows.length} rows, ${headers.length} cols`);

    res.json({
      success : true,
      sessionId,
      filename: req.file.originalname,
      columns : cleanHeaders,
      originalColumns: headers,
      rowCount: rows.length,
      tableName: 'uploaded_data',
      schema  : schemaPreview,
    });

  } catch (err) {
    console.error('[Upload] Error:', err.message);
    fs.unlink(req.file?.path || '', () => {});
    res.status(500).json({ error: 'Upload failed: ' + err.message });
  }
});

module.exports = router;