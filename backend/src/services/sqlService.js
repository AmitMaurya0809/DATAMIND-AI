// backend/src/services/sqlService.js
// KEY RULE:
//   dataSource='demo' → use DB_MODE (mysql or sqlite demo data)
//   dataSource='csv'  → ALWAYS use sql.js SQLite (CSV is never in MySQL)
//
// This means MySQL Workbench users get their DB for demo queries,
// AND still get full CSV upload support via in-memory sql.js.

require('dotenv').config();
const path = require('path');
const fs   = require('fs');

const DB_MODE = (process.env.DB_MODE || 'sqlite').toLowerCase();
const TMP_DIR = path.join(__dirname, '../../tmp');
if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });

console.log(`[DB] Mode: ${DB_MODE.toUpperCase()} | CSV sessions always use sql.js`);

// ── sql.js loader ────────────────────────────────────────────────────────
let _sqlJsPromise = null;
async function getSqlJs() {
  if (!_sqlJsPromise) _sqlJsPromise = require('sql.js')();
  return _sqlJsPromise;
}

// ── In-memory demo DB (sqlite mode only) ─────────────────────────────────
let _demoDB = null;
// sessionId → { db, schema, dbPath }
const _sessions = new Map();

// ════════════════════════════════════════════════════════════════════
// DEMO SQLITE DATA
// ════════════════════════════════════════════════════════════════════
async function getDemoDb() {
  if (_demoDB) return _demoDB;
  const SQL = await getSqlJs();
  const db  = new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT, region TEXT, product TEXT,
      category TEXT, revenue REAL, units INTEGER, cost REAL
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, category TEXT, price REAL, stock INTEGER
    );
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, department TEXT,
      salary REAL, hire_date TEXT, performance_score REAL
    );
  `);

  const regions  = ['East','West','North','South','Central'];
  const products = ['Laptop Pro','Tablet X','Phone Ultra','Monitor 4K','Keyboard Elite','Mouse Precision','Headset Pro','Webcam HD'];
  const cats     = ['Electronics','Accessories','Software','Services'];
  const months   = Array.from({length:12},(_,i)=>`2024-${String(i+1).padStart(2,'0')}`);
  const depts    = ['Engineering','Sales','Marketing','HR','Finance','Operations'];

  const ins = db.prepare('INSERT INTO sales (date,region,product,category,revenue,units,cost) VALUES (?,?,?,?,?,?,?)');
  months.forEach(m => regions.forEach(r => products.forEach(p => {
    const u=Math.floor(Math.random()*150)+10, pr=Math.random()*900+100;
    const rev=Math.round(u*pr*100)/100;
    ins.run([`${m}-${String(Math.floor(Math.random()*28)+1).padStart(2,'0')}`,r,p,cats[Math.floor(Math.random()*cats.length)],rev,u,Math.round(rev*.6*100)/100]);
  })));
  ins.free();

  const ps=db.prepare('INSERT INTO products(name,category,price,stock)VALUES(?,?,?,?)');
  products.forEach(p=>ps.run([p,cats[0],Math.round(Math.random()*900+100),Math.floor(Math.random()*500+50)]));
  ps.free();

  const es=db.prepare('INSERT INTO employees(name,department,salary,hire_date,performance_score)VALUES(?,?,?,?,?)');
  for(let i=1;i<=80;i++) es.run([`Employee ${i}`,depts[i%depts.length],Math.round(Math.random()*80000+40000),`202${Math.floor(Math.random()*4)}-0${(i%9)+1}-15`,Math.round((Math.random()*4+1)*10)/10]);
  es.free();

  _demoDB = db;
  console.log('[DB] ✅ SQLite demo DB seeded in memory');
  return db;
}

// ════════════════════════════════════════════════════════════════════
// sql.js HELPERS
// ════════════════════════════════════════════════════════════════════
function queryDb(db, sql) {
  const r = db.exec(sql);
  if (!r?.length) return [];
  const { columns, values } = r[0];
  return values.map(row => {
    const obj = {};
    columns.forEach((c,i) => { obj[c] = row[i]; });
    return obj;
  });
}

function queryScalar(db, sql) {
  try { return db.exec(sql)?.[0]?.values?.[0]?.[0] ?? null; }
  catch { return null; }
}

function schemaFromDb(db) {
  const tables = queryDb(db, "SELECT name FROM sqlite_master WHERE type='table'");
  return tables.map(({name}) => {
    const cols   = queryDb(db, `PRAGMA table_info("${name}")`);
    const sample = queryDb(db, `SELECT * FROM "${name}" LIMIT 3`);
    return `TABLE ${name} (\n${cols.map(c=>`  ${c.name} ${c.type}`).join(',\n')}\n)\nSample: ${JSON.stringify(sample)}`;
  }).join('\n\n') || 'No tables found.';
}

// ════════════════════════════════════════════════════════════════════
// CSV SESSION DB (always sql.js, persisted to disk)
// ════════════════════════════════════════════════════════════════════
async function createSessionDb(sessionId, headers, cleanHeaders, rows, colTypes) {
  const SQL    = await getSqlJs();
  const db     = new SQL.Database();
  const dbPath = path.join(TMP_DIR, `${sessionId}.sqljs`);

  const colDefs = cleanHeaders.map((h,i)=>`"${h}" ${colTypes[i]}`).join(', ');
  db.run(`CREATE TABLE uploaded_data (${colDefs})`);

  const stmt = db.prepare(
    `INSERT INTO uploaded_data ("${cleanHeaders.join('","')}") VALUES (${cleanHeaders.map(()=>'?').join(',')})`
  );
  rows.forEach(row => {
    stmt.run(headers.map((h,i) => {
      const raw = (row[h]||'').toString().trim();
      if (!raw) return null;
      return colTypes[i]==='REAL' ? (parseFloat(raw)||null) : raw;
    }));
  });
  stmt.free();

  // Save to disk so server restarts don't lose it
  const bin = db.export();
  fs.writeFileSync(dbPath, Buffer.from(bin));

  // Build schema string
  const schemaStr = _buildSchema(headers, cleanHeaders, colTypes, rows);
  fs.writeFileSync(dbPath+'.schema', schemaStr, 'utf8');

  _sessions.set(sessionId, { db, schema: schemaStr, dbPath });
  console.log(`[DB] ✅ CSV session ${sessionId}: ${rows.length} rows saved (${Math.round(bin.byteLength/1024)}KB)`);
  return { db, schema: schemaStr };
}

function _buildSchema(headers, cleanHeaders, colTypes, rows) {
  const sample = rows.slice(0,3);
  return `TABLE uploaded_data (\n${
    headers.map((h,i)=>{
      const ex = sample.map(r=>r[h]).filter(Boolean).slice(0,3).join(', ');
      return `  ${cleanHeaders[i]} ${colTypes[i]}  -- original: "${h}", examples: ${ex}`;
    }).join(',\n')
  }\n)\nTotal rows: ${rows.length}`;
}

// Load session: memory first, then disk
async function loadSessionDb(sessionId) {
  if (_sessions.has(sessionId)) return _sessions.get(sessionId);

  const dbPath = path.join(TMP_DIR, `${sessionId}.sqljs`);
  if (fs.existsSync(dbPath)) {
    try {
      const SQL    = await getSqlJs();
      const db     = new SQL.Database(fs.readFileSync(dbPath));
      const schema = fs.existsSync(dbPath+'.schema')
        ? fs.readFileSync(dbPath+'.schema','utf8')
        : schemaFromDb(db);
      console.log(`[DB] ♻️  Restored CSV session ${sessionId} from disk`);
      _sessions.set(sessionId, { db, schema, dbPath });
      return { db, schema, dbPath };
    } catch(e) { console.error('[DB] Restore failed:', e.message); }
  }
  return null;
}

function clearSessionDb(sessionId) {
  if (_sessions.has(sessionId)) {
    try { _sessions.get(sessionId).db.close(); } catch {}
    _sessions.delete(sessionId);
  }
  const dbPath = path.join(TMP_DIR, `${sessionId}.sqljs`);
  [dbPath, dbPath+'.schema'].forEach(f=>{ try { if(fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
}

// ════════════════════════════════════════════════════════════════════
// MYSQL (demo data when DB_MODE=mysql)
// ════════════════════════════════════════════════════════════════════
let _pool = null;
function getMySQLPool() {
  if (_pool) return _pool;
  const mysql = require('mysql2/promise');
  _pool = mysql.createPool({
    host    : process.env.DB_HOST||'localhost',
    port    : parseInt(process.env.DB_PORT)||3306,
    database: process.env.DB_NAME||'datamind',
    user    : process.env.DB_USER||'root',
    password: process.env.DB_PASS||'',
    waitForConnections: true, connectionLimit: 10,
  });
  console.log(`[DB] MySQL pool → ${process.env.DB_HOST||'localhost'}/${process.env.DB_NAME||'datamind'}`);
  return _pool;
}

async function _execMySQL(sql) {
  try {
    const [rows] = await getMySQLPool().query(sql);
    return { success:true, rows, rowCount:rows.length };
  } catch(e) { return { success:false, error:e.message, rows:[], rowCount:0 }; }
}

async function _kpisMySQL(kpis) {
  const out = [];
  for (const k of kpis) {
    try {
      const [rows] = await getMySQLPool().query(k.sqlFragment);
      out.push({ label:k.label, value:rows[0]?Object.values(rows[0])[0]:null, format:k.format||'number' });
    } catch { out.push({ label:k.label, value:null, format:k.format||'number' }); }
  }
  return out;
}

async function _schemaMySQL() {
  try {
    const dbName = process.env.DB_NAME||'datamind';
    const [tables] = await getMySQLPool().query(
      'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=? LIMIT 20',[dbName]
    );
    let out = '';
    for (const {TABLE_NAME} of tables) {
      const [cols]   = await getMySQLPool().query(`DESCRIBE \`${TABLE_NAME}\``);
      const [sample] = await getMySQLPool().query(`SELECT * FROM \`${TABLE_NAME}\` LIMIT 3`);
      out += `TABLE ${TABLE_NAME} (\n${cols.map(c=>`  ${c.Field} ${c.Type}`).join(',\n')}\n)\nSample: ${JSON.stringify(sample)}\n\n`;
    }
    return out || 'No tables in MySQL database.';
  } catch(e) { return `MySQL schema error: ${e.message}`; }
}

// ════════════════════════════════════════════════════════════════════
// PUBLIC API
// ════════════════════════════════════════════════════════════════════
const DANGER = /\b(DROP|DELETE|INSERT|UPDATE|ALTER|TRUNCATE|CREATE|GRANT|REVOKE)\b/i;

async function executeSQL(sql, sessionId='demo', dataSource='demo') {
  if (DANGER.test(sql)) return { success:false, error:'Unsafe SQL blocked.', rows:[], rowCount:0 };

  // CSV sessions ALWAYS use sql.js — never MySQL
  if (dataSource === 'csv' || (sessionId !== 'demo' && sessionId)) {
    const session = await loadSessionDb(sessionId);
    if (!session) return {
      success: false,
      error: 'CSV session not found. Please upload your file again.',
      rows: [], rowCount: 0,
    };
    try {
      const rows = queryDb(session.db, sql);
      return { success:true, rows, rowCount:rows.length };
    } catch(e) { return { success:false, error:e.message, rows:[], rowCount:0 }; }
  }

  // Demo data
  if (DB_MODE === 'mysql') return _execMySQL(sql);

  const db = await getDemoDb();
  try {
    const rows = queryDb(db, sql);
    return { success:true, rows, rowCount:rows.length };
  } catch(e) { return { success:false, error:e.message, rows:[], rowCount:0 }; }
}

async function executeKPIs(kpis, sessionId='demo', dataSource='demo') {
  if (!kpis?.length) return [];

  let db = null;
  if (dataSource === 'csv' || (sessionId !== 'demo' && sessionId)) {
    const session = await loadSessionDb(sessionId);
    db = session?.db;
  } else if (DB_MODE === 'mysql') {
    return _kpisMySQL(kpis);
  } else {
    db = await getDemoDb();
  }

  const out = [];
  for (const k of kpis) {
    try {
      out.push({ label:k.label, value: db ? queryScalar(db, k.sqlFragment) : null, format:k.format||'number' });
    } catch { out.push({ label:k.label, value:null, format:k.format||'number' }); }
  }
  return out;
}

async function getSchema(sessionId='demo', dataSource='demo') {
  // CSV sessions always use sql.js
  if (dataSource === 'csv' || (sessionId !== 'demo' && sessionId)) {
    const session = await loadSessionDb(sessionId);
    if (session) return session.schema;
    return 'CSV session not found. Please upload your file again.';
  }

  // Demo data
  if (DB_MODE === 'mysql') return _schemaMySQL();
  const db = await getDemoDb();
  return schemaFromDb(db);
}

module.exports = { executeSQL, executeKPIs, getSchema, clearSessionDb, createSessionDb, getSqlJs };