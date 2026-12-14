// seed.js — chuyển database.json (có cost, stock, category) vào MongoDB. Chạy: npm run seed
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const config = require('./config');
const { connect, getDb, close } = require('./data-source');

const SOURCE = path.join(__dirname, 'database.json');

async function main() {
  const parsed = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  const products = Array.isArray(parsed) ? parsed : parsed.products;
  if (!Array.isArray(products) || products.length === 0) throw new Error('database.json phải là mảng product hoặc { products: [...] }');

  const docs = products.map((p, index) => {
    if (!Number.isInteger(p.id) || p.id <= 0) throw new Error(`product thứ ${index + 1} thiếu id số nguyên dương`);
    if (typeof p.name !== 'string' || p.name.trim() === '') throw new Error(`product id ${p.id} thiếu name`);
    if (typeof p.price !== 'number' || p.price < 0) throw new Error(`product id ${p.id} có price không hợp lệ`);
    if (p.cost !== undefined && (typeof p.cost !== 'number' || p.cost < 0)) throw new Error(`product id ${p.id} có cost không hợp lệ`);
    if (p.stock !== undefined && (!Number.isInteger(p.stock) || p.stock < 0)) throw new Error(`product id ${p.id} có stock không hợp lệ`);

    return {
      id: p.id,
      name: p.name.trim(),
      price: p.price,
      cost: p.cost === undefined ? 0 : p.cost,
      stock: p.stock === undefined ? 0 : p.stock,
      category: typeof p.category === 'string' && p.category.trim() !== '' ? p.category.trim().toLowerCase() : 'khac',
      deleted: false,
    };
  });

  await connect(config);
  const db = getDb();

  await db.collection('products').deleteMany({});
  await db.collection('products').insertMany(docs);

  const maxId = docs.reduce((max, p) => Math.max(max, p.id), 0);
  await db.collection('counters').updateOne({ _id: 'products' }, { $set: { seq: maxId } }, { upsert: true });

  console.log(`Đã seed ${docs.length} product vào ${config.mongoDb}.products (id ${docs[0].id}..${maxId})`);
  console.log(`counters.seq = ${maxId} -> product mới bắt đầu từ id ${maxId + 1}`);

  await close();
}

main().catch(async (err) => {
  console.error('Seed thất bại:', err.message);
  await close();
  process.exit(1);
});
