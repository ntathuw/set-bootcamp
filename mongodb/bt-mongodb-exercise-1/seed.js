// seed.js — chuyển dữ liệu từ database.json vào MongoDB. Chạy: npm run seed
// Xoá sạch collection products rồi nạp lại, và đặt lại counters.seq = id lớn nhất
// để product tạo mới tiếp tục từ id kế tiếp chứ không đâm vào id đã seed.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const config = require('./config');
const { connect, getDb, close } = require('./data-source');

const SOURCE = path.join(__dirname, 'database.json');

async function main() {
  const raw = fs.readFileSync(SOURCE, 'utf8');
  const parsed = JSON.parse(raw);
  const products = Array.isArray(parsed) ? parsed : parsed.products;

  if (!Array.isArray(products) || products.length === 0) {
    throw new Error('database.json phải là mảng product hoặc { products: [...] }');
  }

  await connect(config);
  const db = getDb();

  const docs = products.map((p, index) => {
    if (!Number.isInteger(p.id) || p.id <= 0) throw new Error(`database.json: product thứ ${index + 1} thiếu id số nguyên dương`);
    if (typeof p.name !== 'string' || p.name.trim() === '') throw new Error(`database.json: product id ${p.id} thiếu name`);
    if (typeof p.price !== 'number' || p.price < 0) throw new Error(`database.json: product id ${p.id} có price không hợp lệ`);
    return { id: p.id, name: p.name.trim(), price: p.price };
  });

  await db.collection('products').deleteMany({});
  await db.collection('products').insertMany(docs);

  const maxId = docs.reduce((max, p) => Math.max(max, p.id), 0);
  await db.collection('counters').updateOne({ _id: 'products' }, { $set: { seq: maxId } }, { upsert: true });

  console.log(`Đã seed ${docs.length} product vào ${config.mongoDb}.products`);
  console.log(`counters.seq = ${maxId} (product tạo mới sẽ bắt đầu từ id ${maxId + 1})`);

  await close();
}

main().catch(async (err) => {
  console.error('Seed thất bại:', err.message);
  await close();
  process.exit(1);
});
