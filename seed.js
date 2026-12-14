// seed.js — nạp 3 collection: products, customers, orders (items nhúng, snapshot name + price).
// Chạy: npm run seed
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const config = require('./config');
const { connect, getDb, close } = require('./data-source');

const SOURCE = path.join(__dirname, 'database.json');

async function main() {
  const data = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  if (!Array.isArray(data.products) || !Array.isArray(data.customers) || !Array.isArray(data.orders)) {
    throw new Error('database.json phải có products, customers, orders');
  }

  await connect(config);
  const db = getDb();

  const priceOf = new Map(data.products.map((p) => [p.code, p]));

  // Order trong file chỉ cần productCode + quantity; name/price được chốt (snapshot) ngay lúc seed.
  const orders = data.orders.map((order) => {
    const items = order.items.map((item) => {
      const product = priceOf.get(item.productCode);
      if (!product) throw new Error(`order ${order.code} trỏ tới product không tồn tại: ${item.productCode}`);
      return { productCode: product.code, name: product.name, price: product.price, quantity: item.quantity };
    });
    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return {
      code: order.code,
      customerId: order.customerId,
      items,
      totalAmount,
      createdAt: new Date(order.createdAt),
    };
  });

  await db.collection('orders').deleteMany({});
  await db.collection('products').deleteMany({});
  await db.collection('customers').deleteMany({});

  await db.collection('products').insertMany(data.products.map((p) => ({ ...p })));
  await db.collection('customers').insertMany(data.customers.map((c) => ({ ...c })));
  await db.collection('orders').insertMany(orders);

  const maxCustomerId = data.customers.reduce((max, c) => Math.max(max, c.id), 0);
  await db.collection('counters').updateOne({ _id: 'customers' }, { $set: { seq: maxCustomerId } }, { upsert: true });

  console.log(`Seed xong: ${data.products.length} product, ${data.customers.length} customer, ${orders.length} order`);
  for (const order of orders) console.log(`  ${order.code}: ${order.items.length} dòng hàng, totalAmount = ${order.totalAmount}`);

  await close();
}

main().catch(async (err) => {
  console.error('Seed thất bại:', err.message);
  await close();
  process.exit(1);
});
