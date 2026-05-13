// backend/src/scripts/seedBMW.js
// Seeds the BMW Vehicle Inventory CSV into MySQL as a permanent table.
// Run ONCE from backend folder: node src/scripts/seedBMW.js path/to/BMW_Vehicle_Inventory.csv
//
// After this, users can query BMW data without uploading every time.
// The demo dataset will include: sales, products, employees, AND bmw_vehicles

require('dotenv').config({ path: require('path').join(__dirname,'../../.env') });
const mysql  = require('mysql2/promise');
const fs     = require('fs');
const path   = require('path');
const csv    = require('csv-parser');
const stream = require('stream');

const CSV_PATH = process.argv[2] || path.join(__dirname,'../../../BMW_Vehicle_Inventory.csv');

// Strip bplist wrapper from Safari-saved CSV files
function extractCSV(buf) {
  if (buf.slice(0,6).toString('ascii') !== 'bplist') return buf;
  for (let i = 0; i < Math.min(buf.length-20, 3000); i++) {
    if (buf[i]>=65 && buf[i]<=122) {
      const s = buf.slice(i,i+300).toString('utf8');
      if (/^[a-zA-Z_][a-zA-Z0-9_ ]*,/.test(s)) return buf.slice(i);
    }
  }
  return buf;
}

function parseCSV(buffer) {
  return new Promise((resolve, reject) => {
    const rows=[]; let headers=[];
    stream.Readable.from(buffer.toString('utf8'))
      .pipe(csv({ mapHeaders:({header})=>header.trim().toLowerCase().replace(/[^a-z0-9]/g,'_') }))
      .on('headers', h => { headers=h; })
      .on('data', r => { rows.push(r); })
      .on('error', reject)
      .on('end', ()=>resolve({rows,headers}));
  });
}

async function run() {
  if (!fs.existsSync(CSV_PATH)) {
    console.error(`❌ CSV not found: ${CSV_PATH}`);
    console.error('Usage: node src/scripts/seedBMW.js /path/to/BMW_Vehicle_Inventory.csv');
    process.exit(1);
  }

  console.log(`[Seed] Reading ${CSV_PATH}...`);
  const raw    = fs.readFileSync(CSV_PATH);
  const clean  = extractCSV(raw);
  const {rows,headers} = await parseCSV(clean);
  console.log(`[Seed] Parsed ${rows.length} rows, columns: ${headers.join(', ')}`);

  const pool = await mysql.createPool({
    host    : process.env.DB_HOST||'localhost',
    port    : parseInt(process.env.DB_PORT)||3306,
    database: process.env.DB_NAME||'datamind',
    user    : process.env.DB_USER||'root',
    password: process.env.DB_PASS||'',
    multipleStatements: true,
  });

  // Drop and recreate table
  console.log('[Seed] Creating bmw_vehicles table...');
  await pool.query(`DROP TABLE IF EXISTS bmw_vehicles`);
  await pool.query(`
    CREATE TABLE bmw_vehicles (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      model       VARCHAR(100),
      year        INT,
      price       DECIMAL(10,2),
      transmission VARCHAR(50),
      mileage     INT,
      fuelType    VARCHAR(50),
      tax         INT,
      mpg         DECIMAL(8,2),
      engineSize  DECIMAL(4,2),
      INDEX idx_model(model),
      INDEX idx_year(year),
      INDEX idx_fueltype(fuelType),
      INDEX idx_price(price)
    )
  `);

  // Batch insert 500 rows at a time
  console.log('[Seed] Inserting rows...');
  const batchSize = 500;
  let inserted = 0;

  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    const values = batch.map(r => [
      r.model?.trim()||null,
      parseInt(r.year)||null,
      parseFloat(r.price)||null,
      r.transmission?.trim()||null,
      parseInt(r.mileage)||null,
      r.fueltype?.trim()||r.fuelType?.trim()||null,
      parseInt(r.tax)||null,
      parseFloat(r.mpg)||null,
      parseFloat(r.enginesize||r.engineSize)||null,
    ]);
    await pool.query(
      'INSERT INTO bmw_vehicles (model,year,price,transmission,mileage,fuelType,tax,mpg,engineSize) VALUES ?',
      [values]
    );
    inserted += batch.length;
    process.stdout.write(`\r[Seed] ${inserted}/${rows.length} rows...`);
  }

  console.log(`\n[Seed] ✅ bmw_vehicles table created with ${inserted} rows`);

  // Verify
  const [[{count}]] = await pool.query('SELECT COUNT(*) as count FROM bmw_vehicles');
  console.log(`[Seed] ✅ Verified: ${count} rows in bmw_vehicles`);

  const [[sample]] = await pool.query('SELECT * FROM bmw_vehicles LIMIT 1');
  console.log('[Seed] Sample row:', sample);

  await pool.end();
  console.log('\n[Seed] Done! Now you can query BMW data without uploading the CSV.');
  console.log('Example queries:');
  console.log('  "Show average price by BMW model"');
  console.log('  "Compare fuel types by average MPG"');
  console.log('  "Which year has most vehicles?"');
}

run().catch(e => { console.error('❌', e.message); process.exit(1); });