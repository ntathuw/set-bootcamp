// kiem-tra.js — tự chấm bt-mongodb-exercise-3 (orders + 3 aggregate trong 6 mục bị chấm).
// Tự bật MongoDB riêng (port 27318, .tmp-db/), chạy seed.js thật, không đụng database dev.
'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { MongoClient } = require('mongodb');

const MONGO_PORT = 27318;
const APP_PORT = 3131;
const DB_NAME = 'set_shop_check_ex3';
const MONGO_URI = `mongodb://127.0.0.1:${MONGO_PORT}`;
const TMP_DB = path.join(__dirname, '.tmp-db');
const BASE = `http://127.0.0.1:${APP_PORT}`;

let pass = 0;
const fails = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function check(name, ok, detail) {
  if (ok) {
    pass += 1;
    console.log(`PASS  ${name}`);
  } else {
    fails.push(name);
    console.log(`FAIL  ${name}${detail ? `  -> ${detail}` : ''}`);
  }
}

const show = (r) => `status ${r.status}, body ${r.text.slice(0, 120)}`;
const isJson = (r) => r.ct.includes('application/json');

async function request(method, pathname, { body, raw } = {}) {
  const opts = { method, headers: {} };
  if (raw !== undefined) {
    opts.body = raw;
    opts.headers['Content-Type'] = 'application/json';
  } else if (body !== undefined) {
    opts.body = JSON.stringify(body);
    opts.headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(BASE + pathname, opts);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, ct: res.headers.get('content-type') || '', text, json };
}

function startApp() {
  const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    env: { ...process.env, PORT: String(APP_PORT), MONGODB_URI: MONGO_URI, MONGODB_DB: DB_NAME, API_TOKEN: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.log = '';
  child.stdout.on('data', (b) => {
    child.log += b.toString();
  });
  child.stderr.on('data', (b) => {
    child.log += b.toString();
  });
  return child;
}

async function waitReady(tries = 150) {
  for (let i = 0; i < tries; i += 1) {
    try {
      await fetch(`${BASE}/products`);
      return true;
    } catch {
      await sleep(100);
    }
  }
  return false;
}

function runSeed() {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(__dirname, 'seed.js')], {
      env: { ...process.env, MONGODB_URI: MONGO_URI, MONGODB_DB: DB_NAME },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (b) => {
      out += b.toString();
    });
    child.stderr.on('data', (b) => {
      out += b.toString();
    });
    child.on('exit', (code) => resolve({ code, out }));
  });
}

async function main() {
  fs.rmSync(TMP_DB, { recursive: true, force: true });
  fs.mkdirSync(TMP_DB, { recursive: true });

  console.log(`Bật MongoDB riêng cho bài chấm ở port ${MONGO_PORT}...`);
  const mongod = await MongoMemoryServer.create({
    instance: { port: MONGO_PORT, ip: '127.0.0.1', portGeneration: false, dbPath: TMP_DB, storageEngine: 'wiredTiger' },
  });

  const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const db = client.db(DB_NAME);

  console.log('\n--- 0. Ba collection + seed ---');
  const seeded = await runSeed();
  check('seed.js chạy thành công', seeded.code === 0, seeded.out.trim());
  const collections = (await db.listCollections().toArray()).map((c) => c.name);
  check('Có đủ 3 collection products, customers, orders', ['products', 'customers', 'orders'].every((c) => collections.includes(c)), collections.join(','));
  check('products = 5', (await db.collection('products').countDocuments()) === 5);
  check('customers = 2', (await db.collection('customers').countDocuments()) === 2);
  check('orders = 5', (await db.collection('orders').countDocuments()) === 5);
  const orderIndexes = (await db.collection('orders').indexes()).map((i) => `${i.name}${i.unique ? '(unique)' : ''}`);
  check('orders.code có unique index', orderIndexes.includes('code_1(unique)'), orderIndexes.join(', '));
  const productIndexes = (await db.collection('products').indexes()).map((i) => `${i.name}${i.unique ? '(unique)' : ''}`);
  check('products.code có unique index (mã product)', productIndexes.includes('code_1(unique)'), productIndexes.join(', '));

  const app = startApp();
  if (!await waitReady()) {
    console.error(`Server không lên. Log:\n${app.log}`);
    app.kill();
    await mongod.stop({ doCleanup: true });
    process.exit(1);
  }

  console.log('\n--- 1. Order: danh sách + mã đơn ---');
  const list = await request('GET', '/orders');
  check('GET /orders (không page): trả mảng 5 đơn', list.status === 200 && Array.isArray(list.json) && list.json.length === 5, show(list));
  const first = await request('GET', '/orders/DH001');
  check('GET /orders/DH001: 200', first.status === 200, show(first));
  check('Order có items nhúng (mảng) và customerId', Array.isArray(first.json.items) && first.json.customerId === 1, JSON.stringify(first.json.items));

  console.log('\n--- 2. Snapshot name + price tại thời điểm mua ---');
  await db.collection('products').updateOne({ code: 'SP001' }, { $set: { price: 99999, name: 'Bút bi xanh (đổi giá)' } });
  const afterPriceChange = await request('GET', '/orders/DH001');
  const item = afterPriceChange.json.items[0];
  check('Đổi giá product sau khi mua: order vẫn giữ giá cũ 5000', item.price === 5000, `price trong order = ${item.price}`);
  check('Đổi tên product sau khi mua: order vẫn giữ tên cũ', item.name === 'Bút bi xanh', `name trong order = ${item.name}`);

  console.log('\n--- 3. $lookup: thông tin khách mới nhất ---');
  await db.collection('customers').updateOne({ id: 1 }, { $set: { name: 'Nguyễn Văn An (đổi tên)', phone: '0909999999' } });
  const withCustomer = await request('GET', '/orders/DH001');
  check('Order trả kèm object customer (từ $lookup)', withCustomer.json.customer && typeof withCustomer.json.customer === 'object', JSON.stringify(withCustomer.json.customer));
  check('$lookup lấy thông tin khách MỚI NHẤT', withCustomer.json.customer.name === 'Nguyễn Văn An (đổi tên)' && withCustomer.json.customer.phone === '0909999999', JSON.stringify(withCustomer.json.customer));
  check('$lookup không làm hỏng snapshot giá trong items', withCustomer.json.items[0].price === 5000, `price = ${withCustomer.json.items[0].price}`);

  console.log('\n--- 4. Aggregate ①: báo cáo từng đơn ---');
  const report = await request('GET', '/reports/orders');
  check('GET /reports/orders: 200 và 5 dòng', report.status === 200 && report.json.length === 5, show(report));
  const byCode = new Map(report.json.map((row) => [row.code, row]));
  check('Mỗi dòng có totalAmount và productCount', report.json.every((row) => typeof row.totalAmount === 'number' && typeof row.productCount === 'number'));
  check('DH001: totalAmount 10000, productCount 1', byCode.get('DH001').totalAmount === 10000 && byCode.get('DH001').productCount === 1, JSON.stringify(byCode.get('DH001')));
  check('DH003: totalAmount 100000', byCode.get('DH003').totalAmount === 100000, JSON.stringify(byCode.get('DH003')));
  check('DH005: 2 dòng hàng, totalAmount 52000', byCode.get('DH005').productCount === 2 && byCode.get('DH005').totalAmount === 52000, JSON.stringify(byCode.get('DH005')));
  check('totalQuantity cộng đúng (DH005 = 2)', byCode.get('DH005').totalQuantity === 2, JSON.stringify(byCode.get('DH005')));

  console.log('\n--- 5. Aggregate ②: $bucket 50k / 100k ---');
  const buckets = await request('GET', '/reports/order-buckets');
  check('GET /reports/order-buckets: 200 và 3 nhóm', buckets.status === 200 && buckets.json.length === 3, show(buckets));
  const bucketMap = new Map(buckets.json.map((b) => [b.bucket, b]));
  check('nhóm duoi-50k: 2 đơn (DH001, DH002)', bucketMap.get('duoi-50k') && bucketMap.get('duoi-50k').count === 2, JSON.stringify(bucketMap.get('duoi-50k')));
  check('nhóm 50k-100k: 2 đơn (DH003, DH005)', bucketMap.get('50k-100k') && bucketMap.get('50k-100k').count === 2, JSON.stringify(bucketMap.get('50k-100k')));
  check('nhóm tren-100k: 1 đơn (DH004)', bucketMap.get('tren-100k') && bucketMap.get('tren-100k').count === 1, JSON.stringify(bucketMap.get('tren-100k')));
  check(
    'Đơn đúng 100.000đ (DH003) nằm ở nhóm GIỮA',
    bucketMap.get('50k-100k') && bucketMap.get('50k-100k').orders.includes('DH003'),
    JSON.stringify(bucketMap.get('50k-100k')),
  );
  check('Tổng doanh thu 3 nhóm = tổng totalAmount các đơn (360000)', buckets.json.reduce((s, b) => s + b.revenue, 0) === 360000, JSON.stringify(buckets.json.map((b) => b.revenue)));

  console.log('\n--- 6. Aggregate ③: phân trang đơn + tổng số đơn ---');
  const page1 = await request('GET', '/orders?page=1&limit=2');
  const shapeOk = page1.status === 200 && page1.json && Array.isArray(page1.json.data) && page1.json.page === 1 && page1.json.limit === 2 && page1.json.total === 5 && page1.json.totalPages === 3;
  check('page=1&limit=2: shape {data,page,limit,total,totalPages}', shapeOk, show(page1));
  check('page=1&limit=2: đúng 2 đơn', page1.json.data && page1.json.data.length === 2, `nhận ${page1.json.data && page1.json.data.length}`);
  const page3 = await request('GET', '/orders?page=3&limit=2');
  check('page cuối: còn 1 đơn', page3.json.data.length === 1, `nhận ${page3.json.data.length}`);
  const pageOver = await request('GET', '/orders?page=9&limit=2');
  check('page vượt: data rỗng, total vẫn 5', pageOver.json.data.length === 0 && pageOver.json.total === 5, show(pageOver));
  check('page=0: 400', (await request('GET', '/orders?page=0')).status === 400, 'expected 400');
  check('limit=101: 400', (await request('GET', '/orders?limit=101')).status === 400, 'expected 400');

  console.log('\n--- 7. Tạo đơn: server tự chốt giá, không tin giá client ---');
  const newOrder = await request('POST', '/orders', {
    body: { code: 'DH100', customerId: 2, items: [{ productCode: 'SP002', quantity: 2, price: 1 }] },
  });
  check('POST /orders: 201', newOrder.status === 201, show(newOrder));
  check('items lưu giá từ product (12000), bỏ giá client gửi (1)', newOrder.json && newOrder.json.items[0].price === 12000, JSON.stringify(newOrder.json && newOrder.json.items));
  check('totalAmount tự tính = 24000', newOrder.json && newOrder.json.totalAmount === 24000, JSON.stringify(newOrder.json && newOrder.json.totalAmount));

  console.log('\n--- 8. Unique mã đơn / mã product ---');
  const dupOrder = await request('POST', '/orders', { body: { code: 'DH100', customerId: 1, items: [{ productCode: 'SP001', quantity: 1 }] } });
  check('Trùng mã đơn: 409 JSON', dupOrder.status === 409 && isJson(dupOrder), show(dupOrder));
  check('409 không lộ E11000', !/E11000/.test(dupOrder.text), dupOrder.text);
  const dupProduct = await request('POST', '/products', { body: { code: 'SP001', name: 'Trùng mã', price: 1000 } });
  check('Trùng mã product: 409 JSON', dupProduct.status === 409 && isJson(dupProduct), show(dupProduct));

  console.log('\n--- 9. Validate tạo đơn ---');
  check('product không tồn tại: 404', (await request('POST', '/orders', { body: { code: 'DH101', customerId: 1, items: [{ productCode: 'SP999', quantity: 1 }] } })).status === 404, 'expected 404');
  check('customer không tồn tại: 404', (await request('POST', '/orders', { body: { code: 'DH102', customerId: 999, items: [{ productCode: 'SP001', quantity: 1 }] } })).status === 404, 'expected 404');
  check('items rỗng: 400', (await request('POST', '/orders', { body: { code: 'DH103', customerId: 1, items: [] } })).status === 400, 'expected 400');
  check('quantity = 0: 400', (await request('POST', '/orders', { body: { code: 'DH104', customerId: 1, items: [{ productCode: 'SP001', quantity: 0 }] } })).status === 400, 'expected 400');
  check('thiếu code đơn: 400', (await request('POST', '/orders', { body: { customerId: 1, items: [{ productCode: 'SP001', quantity: 1 }] } })).status === 400, 'expected 400');
  check('body JSON hỏng: 400', (await request('POST', '/orders', { raw: '{abc' })).status === 400, 'expected 400');
  check('GET /orders/KKHONGCO: 404', (await request('GET', '/orders/KKHONGCO')).status === 404, 'expected 404');
  check('GET /khong-co: 404', (await request('GET', '/khong-co')).status === 404, 'expected 404');

  console.log('\n--- 10. Index cho tra cứu đơn ---');
  const explain = await request('GET', '/orders/DH001/explain');
  const plan = explain.status === 200 ? JSON.stringify(explain.json.queryPlanner.winningPlan) : '';
  check('explain mã đơn: dùng IXSCAN', /IXSCAN/.test(plan), plan.slice(0, 160));
  check('explain mã đơn: KHÔNG COLLSCAN', !/COLLSCAN/.test(plan), plan.slice(0, 160));
  check('explain dùng index code_1', /code_1/.test(plan), plan.slice(0, 160));

  app.kill();
  await sleep(300);
  await client.close();
  await mongod.stop({ doCleanup: true });
  fs.rmSync(TMP_DB, { recursive: true, force: true });

  const total = pass + fails.length;
  console.log(`\nPASS ${pass}, FAIL ${fails.length}  (tổng ${total} bước)`);
  process.exit(fails.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
