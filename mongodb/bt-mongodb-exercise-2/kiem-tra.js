// kiem-tra.js — tự chấm bt-mongodb-exercise-2.
// Tự bật MongoDB riêng (port 27218, .tmp-db/) + chạy seed.js thật, không đụng database đang dev.
// Chạy: node kiem-tra.js
'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { MongoClient } = require('mongodb');

const MONGO_PORT = 27218;
const APP_PORT = 3121;
const DB_NAME = 'set_products_check_ex2';
const MONGO_URI = `mongodb://127.0.0.1:${MONGO_PORT}`;
const TMP_DB = path.join(__dirname, '.tmp-db');
const BASE = `http://127.0.0.1:${APP_PORT}`;
const SEED = JSON.parse(fs.readFileSync(path.join(__dirname, 'database.json'), 'utf8'));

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

const show = (r) => `status ${r.status}, body ${r.text.slice(0, 100)}`;
const isJson = (r) => r.ct.includes('application/json');

async function request(method, pathname, { body, raw, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };
  if (raw !== undefined) {
    opts.body = raw;
    opts.headers['Content-Type'] = opts.headers['Content-Type'] || 'application/json';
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
  return { status: res.status, ct: res.headers.get('content-type') || '', allow: res.headers.get('allow'), text, json };
}

function startApp(env = {}) {
  const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    env: { ...process.env, PORT: String(APP_PORT), MONGODB_URI: MONGO_URI, MONGODB_DB: DB_NAME, API_TOKEN: '', ...env },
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

function planStages(plan) {
  const text = JSON.stringify(plan.queryPlanner.winningPlan);
  return {
    text,
    hasIndexScan: text.includes('IXSCAN'),
    hasCollectionScan: text.includes('COLLSCAN'),
    hasBlockingSort: text.includes('"SORT"') || text.includes('SORT_MERGE'),
  };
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

  console.log('\n--- 0. Seed database.json ---');
  const seeded = await runSeed();
  check('seed.js chạy thành công', seeded.code === 0, seeded.out.trim());
  check(`seed ${SEED.length} product`, (await db.collection('products').countDocuments()) === SEED.length, 'số document không khớp');
  const counters = await db.collection('counters').findOne({ _id: 'products' });
  check('counters.seq = id lớn nhất', counters && counters.seq === SEED.length, `seq ${counters && counters.seq}`);
  const indexes = await db.collection('products').indexes();
  const indexNames = indexes.map((i) => i.name).join(', ');
  check('có unique index cho name (chỉ trên product chưa xoá)', indexNames.includes('name_unique_alive'), indexNames);

  let app = startApp();
  if (!await waitReady()) {
    console.error(`Server không lên. Log:\n${app.log}`);
    app.kill();
    await mongod.stop({ doCleanup: true });
    process.exit(1);
  }

  console.log('\n--- 1. Trả về đúng shape ---');
  const all = await request('GET', '/products');
  check('GET /products (không page): trả MẢNG như client cũ', all.status === 200 && Array.isArray(all.json), show(all));
  check(`GET /products: đủ ${SEED.length} product`, all.json.length === SEED.length, `nhận ${all.json.length}`);
  check('product có cost, stock, category', all.json[0].cost !== undefined && all.json[0].stock !== undefined && all.json[0].category !== undefined);
  check('response KHÔNG lộ _id / deleted / deletedAt', all.json[0]._id === undefined && all.json[0].deleted === undefined && all.json[0].deletedAt === undefined, JSON.stringify(all.json[0]));

  console.log('\n--- 2. Filter ---');
  const priceRange = await request('GET', '/products?minPrice=10000&maxPrice=20000');
  check('minPrice/maxPrice: mọi kết quả nằm trong khoảng', priceRange.json.every((p) => p.price >= 10000 && p.price <= 20000), JSON.stringify(priceRange.json.map((p) => p.price)));

  const multiCat = await request('GET', '/products?category=but,giay');
  check('category=but,giay dùng $in (4 bút + 2 giấy)', multiCat.json.length === 6 && multiCat.json.every((p) => ['but', 'giay'].includes(p.category)), `${multiCat.json.length} product`);

  const excluded = await request('GET', '/products?excludeCategory=but');
  check('excludeCategory=but dùng $ne', excluded.json.every((p) => p.category !== 'but') && excluded.json.length === 14, `${excluded.json.length} product`);

  const inStock = await request('GET', '/products?inStock=true');
  check('inStock=true: stock > 0', inStock.json.length === 15 && inStock.json.every((p) => p.stock > 0), `${inStock.json.length} product`);

  const outStock = await request('GET', '/products?inStock=false');
  check('inStock=false: stock = 0', outStock.json.length === 3 && outStock.json.every((p) => p.stock === 0), `${outStock.json.length} product`);

  const qLower = await request('GET', '/products?q=bút');
  const qUpper = await request('GET', '/products?q=BÚT');
  check('q= không phân biệt hoa thường', qLower.json.length === 4 && qUpper.json.length === 4, `thường ${qLower.json.length}, hoa ${qUpper.json.length}`);

  const qRegex = await request('GET', '/products?q=a.b');
  check('q có ký tự regex (. ) không làm nổ truy vấn', qRegex.status === 200, show(qRegex));

  console.log('\n--- 3. Sort ---');
  const priceDesc = await request('GET', '/products?sort=price&order=desc');
  const prices = priceDesc.json.map((p) => p.price);
  check('sort=price&order=desc giảm dần', prices.every((v, i) => i === 0 || prices[i - 1] >= v), prices.join(','));
  const nameAsc = await request('GET', '/products?sort=name&order=asc');
  check('sort=name&order=asc trả 200 và đủ phần tử', nameAsc.status === 200 && nameAsc.json.length === SEED.length, show(nameAsc));
  const stockAsc = await request('GET', '/products?sort=stock&order=asc');
  const stocks = stockAsc.json.map((p) => p.stock);
  check('sort=stock&order=asc tăng dần', stocks.every((v, i) => i === 0 || stocks[i - 1] <= v), stocks.join(','));

  console.log('\n--- 4. Query sai -> 400 ---');
  for (const bad of [
    '/products?sort=abc',
    '/products?order=down',
    '/products?minPrice=-1',
    '/products?minPrice=20000&maxPrice=10000',
    '/products?limit=0',
    '/products?limit=101',
    '/products?page=0',
    '/products?page=abc',
    '/products?inStock=yes',
    '/products?category=',
    '/products?q=',
  ]) {
    const r = await request('GET', bad);
    check(`${bad}: 400 JSON`, r.status === 400 && isJson(r), show(r));
  }

  console.log('\n--- 5. Phân trang ---');
  const page1 = await request('GET', '/products?page=1&limit=5');
  const shapeOk =
    page1.status === 200 &&
    page1.json &&
    Array.isArray(page1.json.data) &&
    page1.json.page === 1 &&
    page1.json.limit === 5 &&
    page1.json.total === SEED.length &&
    page1.json.totalPages === Math.ceil(SEED.length / 5);
  check('page=1&limit=5: shape {data,page,limit,total,totalPages}', shapeOk, show(page1));
  check('page=1&limit=5: 5 phần tử', page1.json.data.length === 5, `nhận ${page1.json.data.length}`);

  const pageLast = await request('GET', '/products?page=4&limit=5');
  check('page cuối: còn đúng phần dư', pageLast.json.data.length === SEED.length - 15, `nhận ${pageLast.json.data.length}`);

  const pageOver = await request('GET', '/products?page=99&limit=5');
  check('page vượt tổng: data rỗng nhưng total vẫn đúng', pageOver.json.data.length === 0 && pageOver.json.total === SEED.length, show(pageOver));

  const filteredPage = await request('GET', '/products?category=but&page=1&limit=2');
  check('page + filter: total theo filter (4 bút)', filteredPage.json.total === 4 && filteredPage.json.totalPages === 2, `total ${filteredPage.json.total}`);

  const noOverlap = await request('GET', '/products?page=1&limit=5');
  const pageTwo = await request('GET', '/products?page=2&limit=5');
  const idsA = noOverlap.json.data.map((p) => p.id).join(',');
  const idsB = pageTwo.json.data.map((p) => p.id).join(',');
  check('page 1 và page 2 không trùng phần tử', idsA !== idsB, `${idsA} vs ${idsB}`);

  console.log('\n--- 6. Unique name ---');
  const dup = await request('POST', '/products', { body: { name: 'Vở ô ly 96 trang', price: 12000 } });
  check('POST trùng name: 409 JSON', dup.status === 409 && isJson(dup), show(dup));
  check('409 không lộ lỗi thô E11000', !/E11000/.test(dup.text), dup.text);

  console.log('\n--- 7. Soft delete + restore ---');
  const delOne = await request('DELETE', '/products/1');
  check('DELETE: 204', delOne.status === 204, show(delOne));
  check('Xoá mềm: GET /products/1 -> 404', (await request('GET', '/products/1')).status === 404, 'expected 404');
  const afterDelete = await request('GET', '/products');
  check('Xoá mềm: list không còn product 1', afterDelete.json.every((p) => p.id !== 1) && afterDelete.json.length === SEED.length - 1, `${afterDelete.json.length} product`);
  const rawDoc = await db.collection('products').findOne({ id: 1 });
  check('Trong DB: deleted=true và có deletedAt', rawDoc.deleted === true && rawDoc.deletedAt instanceof Date, JSON.stringify({ deleted: rawDoc.deleted, deletedAt: rawDoc.deletedAt }));
  check('DELETE lần 2: 404 (đã xoá không tính là tồn tại)', (await request('DELETE', '/products/1')).status === 404, 'expected 404');

  const reuseName = await request('POST', '/products', { body: { name: 'Bút bi xanh', price: 5200, stock: 10, category: 'but' } });
  check('Đã xoá thì được dùng lại tên cũ: 201', reuseName.status === 201, show(reuseName));
  const reusedId = reuseName.json && reuseName.json.id;

  const restoreConflict = await request('POST', '/products/1/restore');
  check('Restore khi tên đã bị product khác dùng: 409 (không phải 500)', restoreConflict.status === 409, show(restoreConflict));
  check('409 restore không lộ E11000', !/E11000/.test(restoreConflict.text), restoreConflict.text);

  await request('DELETE', `/products/${reusedId}`); // bỏ product đang giữ tên để restore được
  const restore = await request('POST', '/products/1/restore');
  check('POST /products/1/restore: 200 và đúng product 1', restore.status === 200 && restore.json.id === 1, show(restore));
  check('Sau restore: GET /products/1 -> 200', (await request('GET', '/products/1')).status === 200, 'expected 200');
  check('restore lần 2: 409 (chưa bị xoá thì không restore)', (await request('POST', '/products/1/restore')).status === 409, 'expected 409');
  check('restore id không tồn tại: 404', (await request('POST', '/products/9999/restore')).status === 404, 'expected 404');

  console.log('\n--- 8. Stock $inc ---');
  const before3 = (await request('GET', '/products/3')).json.stock;
  const dec = await request('PATCH', '/products/3/stock', { body: { change: -3 } });
  check('PATCH stock change -3: 200 và giảm đúng 3', dec.status === 200 && dec.json.stock === before3 - 3, `trước ${before3}, sau ${dec.json && dec.json.stock}`);

  const before4 = (await request('GET', '/products/4')).json.stock;
  const tooMuch = await request('PATCH', '/products/4/stock', { body: { change: -1000 } });
  check('Trừ quá tồn: 409', tooMuch.status === 409 && isJson(tooMuch), show(tooMuch));
  check('Trừ quá tồn: stock không đổi', (await request('GET', '/products/4')).json.stock === before4, `stock hiện tại ${(await request('GET', '/products/4')).json.stock}`);

  for (const badChange of [0, 1.5, '3', null]) {
    const r = await request('PATCH', '/products/3/stock', { body: { change: badChange } });
    check(`change = ${JSON.stringify(badChange)}: 400`, r.status === 400 && isJson(r), show(r));
  }
  check('PATCH stock id không tồn tại: 404', (await request('PATCH', '/products/9999/stock', { body: { change: -1 } })).status === 404, 'expected 404');

  // 5 request trừ 1 cùng lúc trên product chỉ còn 1: đúng 1 thành công nếu $inc + điều kiện là atomic
  const oneLeft = await request('POST', '/products', { body: { name: 'Hang con 1', price: 1000, stock: 1, category: 'khac' } });
  const raceResults = await Promise.all(
    Array.from({ length: 5 }, () => request('PATCH', `/products/${oneLeft.json.id}/stock`, { body: { change: -1 } })),
  );
  const okCount = raceResults.filter((r) => r.status === 200).length;
  const conflictCount = raceResults.filter((r) => r.status === 409).length;
  check('5 request trừ 1 đồng thời trên tồn 1: đúng 1 thắng, 4 xung đột', okCount === 1 && conflictCount === 4, `200: ${okCount}, 409: ${conflictCount}`);
  check('Sau tranh chấp: stock = 0, không âm', (await request('GET', `/products/${oneLeft.json.id}`)).json.stock === 0, 'stock khác 0');

  console.log('\n--- 9. Contract cũ vẫn giữ ---');
  check('GET /products/0x2: 400', (await request('GET', '/products/0x2')).status === 400, 'expected 400');
  check('GET /products/9999: 404', (await request('GET', '/products/9999')).status === 404, 'expected 404');
  check('POST body JSON hỏng: 400', (await request('POST', '/products', { raw: '{abc' })).status === 400, 'expected 400');
  check('POST thiếu name: 400', (await request('POST', '/products', { body: { price: 1000 } })).status === 400, 'expected 400');
  check('PUT id không tồn tại: 404', (await request('PUT', '/products/9999', { body: { name: 'X', price: 1 } })).status === 404, 'expected 404');
  check('PATCH body rỗng: 400', (await request('PATCH', '/products/2', { body: {} })).status === 400, 'expected 400');
  check('GET /khong-co: 404', (await request('GET', '/khong-co')).status === 404, 'expected 404');
  const wrongMethod = await request('DELETE', '/products');
  check('DELETE /products: 405 kèm Allow', wrongMethod.status === 405 && /GET/.test(wrongMethod.allow || ''), `allow ${wrongMethod.allow}`);

  console.log('\n--- 10. Index: explain phải IXSCAN ---');
  const plan = await request('GET', '/products/explain?minPrice=10000&sort=price&page=1&limit=5');
  check('GET /products/explain: 200', plan.status === 200, show(plan));
  const stages = plan.status === 200 ? planStages(plan.json) : { hasIndexScan: false, hasCollectionScan: true, text: '' };
  check('explain: dùng IXSCAN', stages.hasIndexScan, stages.text.slice(0, 160));
  check('explain: KHÔNG có COLLSCAN', !stages.hasCollectionScan, stages.text.slice(0, 160));
  check('explain: không phải sort trong bộ nhớ (dùng được thứ tự của index)', !stages.hasBlockingSort, stages.text.slice(0, 160));
  const stats = plan.json && plan.json.executionStats;
  check('explain có executionStats (totalKeysExamined, totalDocsExamined)', stats && typeof stats.totalKeysExamined === 'number', JSON.stringify(stats && { keys: stats.totalKeysExamined, docs: stats.totalDocsExamined }));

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
