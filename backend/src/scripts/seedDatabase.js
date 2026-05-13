// ================================================================
// scripts/seedDatabase.js — Run ONCE to set up MySQL demo data
// Usage: node src/scripts/seedDatabase.js
// ================================================================
const mysql = require('mysql2/promise');
require('dotenv').config();

async function seed() {
  const DB = process.env.DB_NAME || 'datamind';
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST || 'localhost',
    port:     parseInt(process.env.DB_PORT) || 3306,
    user:     process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
  });

  console.log('✅ Connected to MySQL');
  await conn.execute(`CREATE DATABASE IF NOT EXISTS \`${DB}\``);
  await conn.execute(`USE \`${DB}\``);

  // Drop & recreate
  await conn.execute('DROP TABLE IF EXISTS sales');
  await conn.execute('DROP TABLE IF EXISTS products');
  await conn.execute('DROP TABLE IF EXISTS employees');

  await conn.execute(`CREATE TABLE sales (
    id INT AUTO_INCREMENT PRIMARY KEY, date DATE,
    region VARCHAR(50), product VARCHAR(100), category VARCHAR(50),
    revenue DECIMAL(12,2), units INT, cost DECIMAL(12,2)
  )`);
  await conn.execute(`CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100),
    category VARCHAR(50), price DECIMAL(10,2), stock INT
  )`);
  await conn.execute(`CREATE TABLE employees (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100),
    department VARCHAR(50), salary DECIMAL(10,2),
    hire_date DATE, performance_score DECIMAL(3,1)
  )`);
  console.log('✅ Tables created');

  const regions    = ['East','West','North','South','Central'];
  const prods      = ['Laptop Pro','Tablet X','Phone Ultra','Monitor 4K','Keyboard Elite','Mouse Precision','Headset Pro','Webcam HD'];
  const categories = ['Electronics','Accessories','Software','Services'];
  const months     = ['2024-01','2024-02','2024-03','2024-04','2024-05','2024-06','2024-07','2024-08','2024-09','2024-10','2024-11','2024-12'];

  let salesCount = 0;
  for (const month of months) {
    for (const region of regions) {
      for (const product of prods) {
        const cat     = categories[Math.floor(Math.random()*categories.length)];
        const units   = Math.floor(Math.random()*150)+10;
        const price   = Math.random()*900+100;
        const revenue = Math.round(units*price*100)/100;
        const cost    = Math.round(revenue*0.6*100)/100;
        const day     = String(Math.floor(Math.random()*28)+1).padStart(2,'0');
        await conn.execute(
          'INSERT INTO sales (date,region,product,category,revenue,units,cost) VALUES (?,?,?,?,?,?,?)',
          [`${month}-${day}`,region,product,cat,revenue,units,cost]
        );
        salesCount++;
      }
    }
  }
  console.log(`✅ Seeded ${salesCount} sales rows`);

  for (const p of prods) {
    await conn.execute('INSERT INTO products (name,category,price,stock) VALUES (?,?,?,?)',
      [p, categories[Math.floor(Math.random()*4)], Math.round(Math.random()*900+100), Math.floor(Math.random()*500+50)]);
  }
  console.log('✅ Seeded products');

  const depts = ['Engineering','Sales','Marketing','HR','Finance','Operations'];
  const names = ['Alice Johnson','Bob Smith','Carol White','David Brown','Emma Davis','Frank Miller',
    'Grace Wilson','Henry Moore','Iris Taylor','Jack Anderson','Kate Thomas','Liam Jackson',
    'Mia Harris','Noah Martin','Olivia Lee','Peter Walker','Quinn Hall','Rachel Allen','Sam Young','Tina King'];
  for (let i = 0; i < 80; i++) {
    const nm   = names[i%names.length]+(i>=names.length ? ` ${Math.floor(i/names.length)+1}` : '');
    const dept = depts[Math.floor(Math.random()*depts.length)];
    const sal  = Math.round((Math.random()*80000+40000)*100)/100;
    const y    = 2018+Math.floor(Math.random()*7);
    const m    = String(Math.floor(Math.random()*12)+1).padStart(2,'0');
    const d    = String(Math.floor(Math.random()*28)+1).padStart(2,'0');
    const perf = Math.round((Math.random()*4+1)*10)/10;
    await conn.execute(
      'INSERT INTO employees (name,department,salary,hire_date,performance_score) VALUES (?,?,?,?,?)',
      [nm,dept,sal,`${y}-${m}-${d}`,perf]
    );
  }
  console.log('✅ Seeded 80 employees');

  await conn.end();
  console.log('\n🎉 MySQL demo database ready!');
  console.log('   Run: npm run dev\n');
}

seed().catch(err => { console.error('❌ Seed failed:', err.message); process.exit(1); });