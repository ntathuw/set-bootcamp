// kiem-tra.js — script tự viết để chấm bt-mongodb-exercise-1.
// Tự bật một MongoDB riêng (port 27118, data trong .tmp-db/) nên không đụng database đang dev.
// 1. Chạy lại toàn bộ contract CRUD của bản JSON (status + shape giữ nguyên).
// 2. Kiểm tra phần "Mongo": _id ẩn, id số, counters $inc, dữ liệu còn sau restart.
// 3. Chạy seed.js bằng process thật, đối chiếu số document và counters.
// 4. Chứng minh server không listen khi connect() thất bại.
// Chạy: node kiem-tra.js
'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { MongoClient } = require('mongodb');

const MONGO_PORT = 27118;
const APP_PORT = 3111;
const DEAD_PORT = 3112;
const DB_NAME = 'set_products_check';
const MONGO_URI = `mongodb://127.0.0.1:${MONGO_PORT}`;
const TMP_DB = path.join(__dirname, '.tmp-db');
const BASE = `http://127.0.0.1:${APP_PORT}`;
const SEED_COUNT = JSON.parse(fs.readFileSync(path.join(__dirname, 'database.json'), 'utf8')).length;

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

const show = (r) => `status ${r.status}, content-type ${r.ct || 'trống'}, body ${r.text.slice(0, 90)}`;
const isJson = (r) => r.ct.includes('application/json');

async function request(method, pathname, { body, raw, headers = {}, base = BASE } = {}) {
  const opts = { method, headers: { ...headers } };
  if (raw !== undefined) {
    opts.body = raw;
    opts.headers['Content-Type'] = opts.headers['Content-Type'] || 'application/json';
  } else if (body !== undefined) {
    opts.body = JSON.stringify(body);
    opts.headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(base + pathname, opts);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, ct: res.headers.get('content-type') || '', allow: res.headers.get('allow'), text, json };
}

function startApp({ port = APP_PORT, mongoUri = MONGO_URI, dbName = DB_NAME } = {}) {
  const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    env: { ...process.env, PORT: String(port), MONGODB_URI: mongoUri, MONGODB_DB: dbName, API_TOKEN: '' },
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

async function waitReady(base = BASE, tries = 150) {
  for (let i = 0; i < tries; i += 1) {
    try {
      await fetch(`${base}/products`);
      return true;
    } catch {
      await sleep(100);
    }
  }
  return false;
}

async function stopApp(child) {
  if (!child || child.killed) return;
  child.kill();
  await sleep(300);
}

async function connectDriver() {
  const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  return { client, db: client.db(DB_NAME) };
}

// ---------------------------------------------------------------------------
// Contract CRUD — phải giống hệt bản JSON
// ---------------------------------------------------------------------------
async function runContractSuite() {
  const expect400 = (name, r) => check(name, r.status === 400 && isJson(r), show(r));

  const list = await request('GET', '/products');
  const listOk =
    list.status === 200 &&
    isJson(list) &&
    Array.isArray(list.json) &&
    list.json.every((p) => typeof p.id === 'number' && typeof p.name === 'string' && typeof p.price === 'number');
  check('GET /products: 200, mảng JSON, id/name/price đúng kiểu', listOk, show(list));
  const seedCount = Array.isArray(list.json) ? list.json.length : 0;

  const limit1 = await request('GET', '/products?limit=1');
  check('GET /products?limit=1: 200 và đúng 1 phần tử', limit1.status === 200 && limit1.json.length === 1, show(limit1));
  expect400('GET /products?limit=abc: 400 JSON', await request('GET', '/products?limit=abc'));

  check('GET /products/1: 200', (await request('GET', '/products/1')).status === 200, 'expected 200');
  check('GET /products/9999: 404 JSON', (await request('GET', '/products/9999')).status === 404, 'expected 404');

  for (const bad of ['0x2', '1e0', '2.5', '%20', '01', '-1', 'abc']) {
    expect400(`GET /products/${decodeURIComponent(bad)}: 400 JSON`, await request('GET', `/products/${bad}`));
  }

  const created = await request('POST', '/products', { body: { name: 'Thước kẻ 20cm', price: 4000 } });
  const newId = created.json && created.json.id;
  check('POST /products: 201, id số tự tăng', created.status === 201 && typeof newId === 'number', show(created));

  const created2 = await request('POST', '/products', { body: { name: 'Tẩy trắng', price: 3000 } });
  check('POST lần 2: id tăng dần', created2.status === 201 && created2.json.id > newId, show(created2));

  expect400('POST thiếu name: 400', await request('POST', '/products', { body: { price: 1000 } }));
  expect400('POST name rỗng: 400', await request('POST', '/products', { body: { name: '   ', price: 1000 } }));
  expect400('POST price là chuỗi: 400', await request('POST', '/products', { body: { name: 'Kéo', price: '1000' } }));
  expect400('POST price âm: 400', await request('POST', '/products', { body: { name: 'Kéo', price: -5 } }));
  expect400('POST body JSON hỏng: 400 JSON', await request('POST', '/products', { raw: '{abc' }));
  check('Sau body hỏng: server vẫn sống', (await request('GET', '/products')).status === 200, 'expected 200');

  const put = await request('PUT', `/products/${newId}`, { body: { name: 'Thước kẻ 30cm', price: 6000 } });
  check('PUT /products/:id: 200, thay toàn bộ', put.status === 200 && put.json.name === 'Thước kẻ 30cm' && put.json.price === 6000, show(put));

  const putMissing = await request('PUT', '/products/9999', { body: { name: 'Ma', price: 1000 } });
  const afterPut = await request('GET', '/products');
  check(
    'PUT /products/9999: 404 và không tạo mới ngầm',
    putMissing.status === 404 && afterPut.json.length === seedCount + 2,
    `${show(putMissing)} | số product ${afterPut.json.length}`,
  );
  expect400('PUT thiếu price: 400', await request('PUT', `/products/${newId}`, { body: { name: 'Chỉ tên' } }));

  const patched = await request('PATCH', `/products/${newId}`, { body: { price: 7500 } });
  check('PATCH: 200, chỉ price đổi', patched.status === 200 && patched.json.price === 7500 && patched.json.name === 'Thước kẻ 30cm', show(patched));
  expect400('PATCH body rỗng: 400', await request('PATCH', `/products/${newId}`, { body: {} }));
  check('PATCH /products/9999: 404', (await request('PATCH', '/products/9999', { body: { price: 1 } })).status === 404, 'expected 404');

  const del = await request('DELETE', `/products/${newId}`);
  check('DELETE: 200 hoặc 204', del.status === 200 || del.status === 204, show(del));
  check('Sau DELETE: GET trả 404', (await request('GET', `/products/${newId}`)).status === 404, 'expected 404');
  check('DELETE lần 2: 404 JSON', (await request('DELETE', `/products/${newId}`)).status === 404, 'expected 404');

  const reCreate = await request('POST', '/products', { body: { name: 'Gôm tẩy', price: 2500 } });
  check('id không cấp lại sau DELETE', reCreate.status === 201 && reCreate.json.id > newId, `id cũ ${newId}, id mới ${reCreate.json && reCreate.json.id}`);

  check('GET /khong-co: 404 JSON', (await request('GET', '/khong-co')).status === 404, 'expected 404');
  const delCollection = await request('DELETE', '/products');
  check('DELETE /products: 405 kèm Allow', delCollection.status === 405 && /GET/.test(delCollection.allow || ''), `allow ${delCollection.allow}`);
  check('GET /products/ (dấu / cuối): 200', (await request('GET', '/products/')).status === 200, 'expected 200');
  expect400('POST body rỗng: 400', await request('POST', '/products', { raw: '' }));
  expect400('POST body là mảng: 400', await request('POST', '/products', { raw: '[]' }));

  return reCreate.json.id;
}

// ---------------------------------------------------------------------------
async function main() {
  fs.rmSync(TMP_DB, { recursive: true, force: true });
  fs.mkdirSync(TMP_DB, { recursive: true });

  console.log(`Bật MongoDB riêng cho bài chấm ở port ${MONGO_PORT}...`);
  const mongod = await MongoMemoryServer.create({
    instance: { port: MONGO_PORT, ip: '127.0.0.1', portGeneration: false, dbPath: TMP_DB, storageEngine: 'wiredTiger' },
  });

  let app = startApp();
  if (!await waitReady()) {
    console.error(`Server không lên được. Log:\n${app.log}`);
    app.kill();
    await mongod.stop({ doCleanup: true });
    process.exit(1);
  }

  const { client, db } = await connectDriver();

  // Chuẩn bị dữ liệu: seed đúng 12 product như database.json
  await db.collection('products').deleteMany({});
  const seedDocs = JSON.parse(fs.readFileSync(path.join(__dirname, 'database.json'), 'utf8'));
  await db.collection('products').insertMany(seedDocs);
  await db.collection('counters').updateOne({ _id: 'products' }, { $set: { seq: Math.max(...seedDocs.map((p) => p.id)) } }, { upsert: true });

  console.log('\n--- 1. Contract CRUD (phải giống hệt bản JSON) ---');
  const lastId = await runContractSuite();

  console.log('\n--- 2. Phần MongoDB ---');
  const raw = await db.collection('products').findOne({ id: lastId });
  check('Document trong Mongo có _id (khoá nội bộ của Mongo)', raw && raw._id !== undefined, 'không thấy _id');

  const apiDoc = await request('GET', `/products/${lastId}`);
  check('API KHÔNG trả _id ra ngoài', apiDoc.json && apiDoc.json._id === undefined, JSON.stringify(apiDoc.json));
  check('API trả id dạng số, không phải ObjectId', apiDoc.json && typeof apiDoc.json.id === 'number', `id = ${apiDoc.json && apiDoc.json.id}`);

  const counter = await db.collection('counters').findOne({ _id: 'products' });
  const maxInDb = await db.collection('products').find().sort({ id: -1 }).limit(1).toArray();
  check(
    'counters.seq = id lớn nhất trong collection',
    counter && maxInDb[0] && counter.seq === maxInDb[0].id,
    `counters.seq ${counter && counter.seq}, max id ${maxInDb[0] && maxInDb[0].id}`,
  );

  // restart app (mongod vẫn chạy) -> dữ liệu và bộ đếm phải sống sót
  const beforeRestart = await request('POST', '/products', { body: { name: 'Truoc restart', price: 111 } });
  await stopApp(app);
  app = startApp();
  if (!await waitReady()) {
    console.error(`Server không lên lại được. Log:\n${app.log}`);
    app.kill();
    await mongod.stop({ doCleanup: true });
    process.exit(1);
  }

  const afterRestart = await request('GET', `/products/${beforeRestart.json.id}`);
  check('Restart server: dữ liệu cũ vẫn còn', afterRestart.status === 200, show(afterRestart));

  const afterRestartCreate = await request('POST', '/products', { body: { name: 'Sau restart', price: 222 } });
  check(
    'Restart server: id tiếp tục, không cấp lại',
    afterRestartCreate.status === 201 && afterRestartCreate.json.id > beforeRestart.json.id,
    `trước ${beforeRestart.json.id}, sau ${afterRestartCreate.json && afterRestartCreate.json.id}`,
  );

  await stopApp(app);

  // seed.js chạy bằng process thật
  console.log('\n--- 3. Seed database.json -> Mongo ---');
  const seedRun = await new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(__dirname, 'seed.js')], {
      env: { ...process.env, MONGODB_URI: MONGO_URI, MONGODB_DB: DB_NAME, PORT: String(APP_PORT) },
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
  check('seed.js chạy thành công', seedRun.code === 0, seedRun.out.trim());

  const seededCount = await db.collection('products').countDocuments();
  check(`Sau seed: collection có đúng ${SEED_COUNT} document`, seededCount === SEED_COUNT, `đếm được ${seededCount}`);
  const counterAfterSeed = await db.collection('counters').findOne({ _id: 'products' });
  check('Sau seed: counters.seq = id lớn nhất trong database.json', counterAfterSeed && counterAfterSeed.seq === SEED_COUNT, `seq ${counterAfterSeed && counterAfterSeed.seq}`);

  app = startApp();
  if (!await waitReady()) {
    console.error(`Server không lên được sau seed. Log:\n${app.log}`);
    app.kill();
    await mongod.stop({ doCleanup: true });
    process.exit(1);
  }
  const afterSeed = await request('GET', '/products');
  check('Sau seed: API trả đúng số product đã seed', afterSeed.json.length === SEED_COUNT, `API trả ${afterSeed.json.length}`);
  const nextAfterSeed = await request('POST', '/products', { body: { name: 'Sau seed', price: 333 } });
  check('Sau seed: id mới = id lớn nhất + 1', nextAfterSeed.status === 201 && nextAfterSeed.json.id === SEED_COUNT + 1, `id ${nextAfterSeed.json && nextAfterSeed.json.id}`);
  await stopApp(app);

  // server phải KHÔNG listen khi connect() fail
  console.log('\n--- 4. Connect trước listen ---');
  const deadApp = startApp({ port: DEAD_PORT, mongoUri: 'mongodb://127.0.0.1:1/?serverSelectionTimeoutMS=1500' });
  const exitCode = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve('timeout'), 20000);
    deadApp.on('exit', (code) => {
      clearTimeout(timer);
      resolve(code);
    });
  });
  check('Mongo không kết nối được: server thoát với mã lỗi (không chạy nửa vời)', exitCode !== 'timeout' && exitCode !== 0, `exit ${exitCode}`);
  let listened = true;
  try {
    await fetch(`http://127.0.0.1:${DEAD_PORT}/products`);
  } catch {
    listened = false;
  }
  check('Mongo không kết nối được: port không hề mở (connect trước listen)', listened === false, 'port vẫn mở');
  check('Log có thông báo lỗi kết nối dễ hiểu', /Không kết nối được MongoDB/.test(deadApp.log), deadApp.log.split('\n')[0]);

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
