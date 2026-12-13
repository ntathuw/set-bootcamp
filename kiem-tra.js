// kiem-tra.js — script tự viết (không phải của lớp) để chứng minh bài 2.
// 1. Chạy lại toàn bộ contract của bài 1 trên 2 nguồn dữ liệu: memory và file.
// 2. Restart server với cùng file để chứng minh dữ liệu và bộ đếm id sống sót.
// 3. Chạy chế độ có API_TOKEN để chứng minh requireToken hoạt động mà không đổi contract khi tắt.
// 4. Kiểm tra tĩnh: tầng nào không được làm việc của tầng khác.
// Chạy: node kiem-tra.js   (tự bật server ở port 3011/3012/3013, không cần bật trước)
'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const MEMORY_PORT = 3011;
const FILE_PORT = 3012;
const TOKEN_PORT = 3013;
const DATA_FILE = path.join(__dirname, 'data', 'kiem-tra.json');
const TOKEN = 'demo-token';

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

const show = (r) => `status ${r.status}, content-type ${r.ct || 'trống'}, body ${r.text.slice(0, 80)}`;
const isJson = (r) => r.ct.includes('application/json');

async function request(base, method, pathname, { body, raw, headers = {} } = {}) {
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

function startServer(port, extraEnv = {}) {
  const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    env: { ...process.env, PORT: String(port), ...extraEnv },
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

async function waitReady(base, tries = 150) {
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

async function stop(child) {
  if (!child || child.killed) return;
  child.kill();
  await sleep(300);
}

// ---------------------------------------------------------------------------
// Contract giống hệt bài 1 — chạy nguyên si trên từng nguồn dữ liệu
// ---------------------------------------------------------------------------
async function runContractSuite(base, tag) {
  const expect400 = (name, r) => check(`[${tag}] ${name}`, r.status === 400 && isJson(r), show(r));

  const list = await request(base, 'GET', '/products');
  const listOk =
    list.status === 200 &&
    isJson(list) &&
    Array.isArray(list.json) &&
    list.json.length >= 2 &&
    list.json.every((p) => typeof p.id === 'number' && typeof p.name === 'string' && typeof p.price === 'number');
  check(`[${tag}] GET /products: 200, mảng JSON, product có id/name/price đúng kiểu`, listOk, show(list));
  const seedCount = Array.isArray(list.json) ? list.json.length : 0;

  const limit1 = await request(base, 'GET', '/products?limit=1');
  check(`[${tag}] GET /products?limit=1: 200 và đúng 1 phần tử`, limit1.status === 200 && limit1.json.length === 1, show(limit1));
  expect400('GET /products?limit=abc: 400 JSON', await request(base, 'GET', '/products?limit=abc'));

  const one = await request(base, 'GET', '/products/1');
  check(`[${tag}] GET /products/1: 200 và đúng product id 1`, one.status === 200 && one.json && one.json.id === 1, show(one));
  check(`[${tag}] GET /products/9999: 404 JSON`, (await request(base, 'GET', '/products/9999')).status === 404, 'expected 404');

  for (const bad of ['0x2', '1e0', '2.5', '%20', '01', '-1', 'abc']) {
    expect400(`GET /products/${decodeURIComponent(bad)}: 400 JSON`, await request(base, 'GET', `/products/${bad}`));
  }

  const created = await request(base, 'POST', '/products', { body: { name: 'Thước kẻ 20cm', price: 4000 } });
  const newId = created.json && created.json.id;
  check(`[${tag}] POST /products: 201 và id tự tăng`, created.status === 201 && typeof newId === 'number', show(created));

  const created2 = await request(base, 'POST', '/products', { body: { name: 'Tẩy trắng', price: 3000 } });
  check(`[${tag}] POST lần 2: id tăng dần`, created2.status === 201 && created2.json.id > newId, show(created2));

  expect400('POST thiếu name: 400', await request(base, 'POST', '/products', { body: { price: 1000 } }));
  expect400('POST name rỗng: 400', await request(base, 'POST', '/products', { body: { name: '   ', price: 1000 } }));
  expect400('POST price là chuỗi: 400', await request(base, 'POST', '/products', { body: { name: 'Kéo', price: '1000' } }));
  expect400('POST price âm: 400', await request(base, 'POST', '/products', { body: { name: 'Kéo', price: -5 } }));
  expect400('POST body JSON hỏng: 400 JSON', await request(base, 'POST', '/products', { raw: '{abc' }));
  check(`[${tag}] Sau body hỏng: server vẫn sống`, (await request(base, 'GET', '/products')).status === 200, 'expected 200');

  const put = await request(base, 'PUT', `/products/${newId}`, { body: { name: 'Thước kẻ 30cm', price: 6000 } });
  check(`[${tag}] PUT /products/:id: 200, thay toàn bộ`, put.status === 200 && put.json.name === 'Thước kẻ 30cm' && put.json.price === 6000, show(put));

  const putMissing = await request(base, 'PUT', '/products/9999', { body: { name: 'Ma', price: 1000 } });
  const afterPutMissing = await request(base, 'GET', '/products');
  check(
    `[${tag}] PUT /products/9999: 404 và không tạo mới ngầm`,
    putMissing.status === 404 && afterPutMissing.json.length === seedCount + 2,
    `${show(putMissing)} | số product ${afterPutMissing.json.length}`,
  );
  expect400('PUT thiếu price: 400', await request(base, 'PUT', `/products/${newId}`, { body: { name: 'Chỉ tên' } }));

  const patched = await request(base, 'PATCH', `/products/${newId}`, { body: { price: 7500 } });
  check(`[${tag}] PATCH: 200, chỉ price đổi`, patched.status === 200 && patched.json.price === 7500 && patched.json.name === 'Thước kẻ 30cm', show(patched));
  expect400('PATCH body rỗng: 400', await request(base, 'PATCH', `/products/${newId}`, { body: {} }));
  check(`[${tag}] PATCH /products/9999: 404`, (await request(base, 'PATCH', '/products/9999', { body: { price: 1 } })).status === 404, 'expected 404');

  const del = await request(base, 'DELETE', `/products/${newId}`);
  check(`[${tag}] DELETE: 200 hoặc 204`, del.status === 200 || del.status === 204, show(del));
  check(`[${tag}] Sau DELETE: GET trả 404`, (await request(base, 'GET', `/products/${newId}`)).status === 404, 'expected 404');
  check(`[${tag}] DELETE lần 2: 404 JSON`, (await request(base, 'DELETE', `/products/${newId}`)).status === 404, 'expected 404');

  const reCreate = await request(base, 'POST', '/products', { body: { name: 'Gôm tẩy', price: 2500 } });
  check(`[${tag}] id không cấp lại sau DELETE`, reCreate.status === 201 && reCreate.json.id > newId, `id cũ ${newId}, id mới ${reCreate.json && reCreate.json.id}`);

  check(`[${tag}] GET /khong-co: 404 JSON`, (await request(base, 'GET', '/khong-co')).status === 404, 'expected 404');
  check(`[${tag}] GET /products/:id trả JSON`, isJson(await request(base, 'GET', '/products/1')), 'expected application/json');

  const delCollection = await request(base, 'DELETE', '/products');
  check(
    `[${tag}] DELETE /products: 405 kèm Allow`,
    delCollection.status === 405 && /GET/.test(delCollection.allow || ''),
    `status ${delCollection.status}, allow ${delCollection.allow}`,
  );

  const slash = await request(base, 'GET', '/products/');
  check(`[${tag}] GET /products/ (dấu / cuối): 200`, slash.status === 200 && Array.isArray(slash.json), show(slash));

  expect400('POST body rỗng: 400', await request(base, 'POST', '/products', { raw: '' }));
  expect400('POST body là mảng: 400', await request(base, 'POST', '/products', { raw: '[]' }));

  return reCreate.json.id;
}

// ---------------------------------------------------------------------------
// Kiểm tra tĩnh: không nhảy tầng
// ---------------------------------------------------------------------------
function staticChecks() {
  const src = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');

  check('router.js không parse JSON', !/JSON\.parse/.test(src('router.js')), 'router phải chỉ map route');
  check('router.js không require data-source', !/require\('\.\/data-source'\)/.test(src('router.js')), 'router không được biết dữ liệu');
  check('controller.js không require data-source', !/require\('\.\/data-source'\)/.test(src('controller.js')), 'controller phải đi qua repository');
  check(
    'controller.js không tự đọc/ghi mảng dữ liệu',
    /repository\./.test(src('controller.js')) && !/products\.(find|map|filter|slice|push|splice)/.test(src('controller.js')),
    'controller chỉ được gọi repository',
  );
  check('repository.js không ghi response HTTP', !/sendJson|sendNoContent|res\.(write|end)/.test(src('repository.js')), 'repository trả dữ liệu, không trả HTTP');
  check('repository.js không require data-source', !/require\('\.\/data-source'\)/.test(src('repository.js')), 'data-source phải được inject');
  check('chỉ data-source.js chạm file dữ liệu', /fs\.(readFileSync|writeFileSync)/.test(src('data-source.js')), 'nơi duy nhất chạm dữ liệu');
  check('middleware.js có error handler đủ 4 tham số', /function errorHandler\(err, req, res, next\)/.test(src('middleware.js')), 'đúng chữ ký Express');
  check('middleware.js nối bằng next()', (src('middleware.js').match(/\bnext\(\)/g) || []).length >= 5, 'các tầng phải nối bằng next()');
}

// ---------------------------------------------------------------------------
async function main() {
  fs.rmSync(DATA_FILE, { force: true });
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });

  const memoryBase = `http://127.0.0.1:${MEMORY_PORT}`;
  const fileBase = `http://127.0.0.1:${FILE_PORT}`;
  const tokenBase = `http://127.0.0.1:${TOKEN_PORT}`;

  // ---- 1. memory ----
  let child = startServer(MEMORY_PORT);
  if (!await waitReady(memoryBase)) {
    console.error(`Không khởi động được server memory. Log:\n${child.log}`);
    child.kill();
    process.exit(1);
  }
  await runContractSuite(memoryBase, 'memory');
  await stop(child);

  // ---- 2. file ----
  child = startServer(FILE_PORT, { DATA_SOURCE: 'file', DATA_FILE });
  if (!await waitReady(fileBase)) {
    console.error(`Không khởi động được server file. Log:\n${child.log}`);
    child.kill();
    process.exit(1);
  }
  await runContractSuite(fileBase, 'file');

  const beforeRestart = await request(fileBase, 'POST', '/products', { body: { name: 'Kiem tra persistence', price: 111 } });
  const idBeforeRestart = beforeRestart.json && beforeRestart.json.id;
  check('[file] tạo product trước khi restart', beforeRestart.status === 201, show(beforeRestart));
  const fileSize = fs.existsSync(DATA_FILE) ? fs.statSync(DATA_FILE).size : 0;
  check('[file] file dữ liệu có nội dung trên đĩa', fileSize > 0, `file ${DATA_FILE} size ${fileSize}`);
  await stop(child);

  // ---- 3. restart trên cùng file dữ liệu ----
  child = startServer(FILE_PORT, { DATA_SOURCE: 'file', DATA_FILE });
  if (!await waitReady(fileBase)) {
    console.error(`Không khởi động lại được server file. Log:\n${child.log}`);
    child.kill();
    process.exit(1);
  }
  const afterRestart = await request(fileBase, 'GET', '/products');
  const survived = Array.isArray(afterRestart.json) && afterRestart.json.some((p) => p.name === 'Kiem tra persistence');
  check('[file] restart server: dữ liệu cũ vẫn còn', survived, show(afterRestart));

  const nextId = await request(fileBase, 'POST', '/products', { body: { name: 'Sau restart', price: 222 } });
  check(
    '[file] restart server: id tiếp tục, không cấp lại',
    nextId.status === 201 && nextId.json.id > idBeforeRestart,
    `id trước restart ${idBeforeRestart}, id sau restart ${nextId.json && nextId.json.id}`,
  );
  await stop(child);

  // ---- 4. chế độ có token ----
  child = startServer(TOKEN_PORT, { API_TOKEN: TOKEN });
  if (!await waitReady(tokenBase)) {
    console.error(`Không khởi động được server token. Log:\n${child.log}`);
    child.kill();
    process.exit(1);
  }

  const readNoToken = await request(tokenBase, 'GET', '/products');
  check('[token] GET /products không cần token: 200', readNoToken.status === 200, show(readNoToken));

  const postNoToken = await request(tokenBase, 'POST', '/products', { body: { name: 'Khong token', price: 1000 } });
  check('[token] POST không token: 401 JSON', postNoToken.status === 401 && isJson(postNoToken), show(postNoToken));

  const postWrongToken = await request(tokenBase, 'POST', '/products', {
    body: { name: 'Sai token', price: 1000 },
    headers: { Authorization: 'Bearer sai-token' },
  });
  check('[token] POST sai token: 401 JSON', postWrongToken.status === 401 && isJson(postWrongToken), show(postWrongToken));

  const postWithToken = await request(tokenBase, 'POST', '/products', {
    body: { name: 'Co token', price: 1000 },
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  check('[token] POST đúng token: 201', postWithToken.status === 201, show(postWithToken));

  const delNoToken = await request(tokenBase, 'DELETE', `/products/${postWithToken.json && postWithToken.json.id}`);
  check('[token] DELETE không token: 401', delNoToken.status === 401, show(delNoToken));
  await stop(child);

  // ---- 5. tĩnh: không nhảy tầng ----
  staticChecks();

  const total = pass + fails.length;
  console.log(`\nPASS ${pass}, FAIL ${fails.length}  (tổng ${total} bước)`);
  process.exit(fails.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
