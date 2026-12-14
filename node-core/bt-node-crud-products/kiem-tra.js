// kiem-tra.js — script tự viết để tự chấm bài 1 (không phải script của lớp).
// Bật server ở port riêng, chạy đủ 5 route + các chỗ hay mất điểm, in PASS/FAIL.
// Chạy: node kiem-tra.js      (không cần bật server trước)
'use strict';

const { spawn } = require('node:child_process');
const path = require('node:path');

const PORT = Number(process.env.CHECK_PORT) || 3999;
const BASE = `http://127.0.0.1:${PORT}`;

let pass = 0;
const fails = [];

function check(name, ok, detail) {
  if (ok) {
    pass += 1;
    console.log(`PASS  ${name}`);
  } else {
    fails.push(name);
    console.log(`FAIL  ${name}${detail ? `  -> ${detail}` : ''}`);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function req(method, pathname, { body, raw, headers = {} } = {}) {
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

const isJson = (r) => r.ct.includes('application/json');
const show = (r) => `status ${r.status}, content-type ${r.ct || 'trống'}, body ${r.text.slice(0, 80)}`;

async function waitReady(tries = 120) {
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

// Mọi lỗi 400 đều phải là JSON, không phải HTML và không được crash.
function expect400(name, r) {
  check(name, r.status === 400 && isJson(r), show(r));
}

async function main() {
  const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let crash = '';
  child.stderr.on('data', (b) => {
    crash += b.toString();
  });

  const ready = await waitReady();
  if (!ready) {
    console.error(`Không khởi động được server ở ${BASE}. stderr: ${crash || '(trống)'}`);
    child.kill();
    process.exit(1);
  }

  try {
    // ---- 1. GET /products ----
    const list = await req('GET', '/products');
    const listOk =
      list.status === 200 &&
      isJson(list) &&
      Array.isArray(list.json) &&
      list.json.length >= 2 &&
      list.json.every((p) => typeof p.id === 'number' && typeof p.name === 'string' && typeof p.price === 'number');
    check('GET /products: 200, mảng JSON, mỗi product có id/name/price đúng kiểu', listOk, show(list));
    const seedCount = Array.isArray(list.json) ? list.json.length : 0;

    const limit1 = await req('GET', '/products?limit=1');
    check('GET /products?limit=1: 200 và trả đúng 1 phần tử', limit1.status === 200 && Array.isArray(limit1.json) && limit1.json.length === 1, show(limit1));

    const limitBad = await req('GET', '/products?limit=abc');
    expect400('GET /products?limit=abc: 400 JSON (limit phải là số nguyên dương)', limitBad);

    // ---- 2. GET /products/:id ----
    const one = await req('GET', '/products/1');
    check('GET /products/1: 200 và đúng product id 1', one.status === 200 && one.json && one.json.id === 1, show(one));

    const missing = await req('GET', '/products/9999');
    check('GET /products/9999: 404 JSON', missing.status === 404 && isJson(missing), show(missing));

    // ---- 3. id phải được validate chặt: 0x2, 1e0, 2.5, " ", 01, -1, chữ ----
    for (const bad of ['0x2', '1e0', '2.5', '%20', '01', '-1', 'abc']) {
      const r = await req('GET', `/products/${bad}`);
      expect400(`GET /products/${decodeURIComponent(bad)}: 400 JSON (id không phải số nguyên dương chuẩn)`, r);
    }

    // ---- 4. POST /products ----
    const created = await req('POST', '/products', { body: { name: 'Thước kẻ 20cm', price: 4000 } });
    const newId = created.json && created.json.id;
    check('POST /products: 201, trả product vừa tạo có id tự tăng', created.status === 201 && typeof newId === 'number' && created.json.name === 'Thước kẻ 20cm', show(created));

    const created2 = await req('POST', '/products', { body: { name: 'Tẩy trắng', price: 3000 } });
    check('POST /products lần 2: id tăng dần, không trùng', created2.status === 201 && created2.json.id > newId, show(created2));

    // ---- 5. validate body ----
    expect400('POST thiếu name: 400 JSON', await req('POST', '/products', { body: { price: 1000 } }));
    expect400('POST name rỗng "   ": 400 JSON', await req('POST', '/products', { body: { name: '   ', price: 1000 } }));
    expect400('POST price là chuỗi "1000": 400 JSON', await req('POST', '/products', { body: { name: 'Kéo', price: '1000' } }));
    expect400('POST price âm -5: 400 JSON', await req('POST', '/products', { body: { name: 'Kéo', price: -5 } }));
    expect400('POST thiếu price: 400 JSON', await req('POST', '/products', { body: { name: 'Kéo' } }));

    // JSON hỏng: 400 JSON, server không được chết
    expect400('POST body JSON hỏng {abc: 400 JSON, server không chết', await req('POST', '/products', { raw: '{abc' }));
    const afterBroken = await req('GET', '/products');
    check('Sau body JSON hỏng: server vẫn sống (GET /products 200)', afterBroken.status === 200, show(afterBroken));

    // ---- 6. PUT (thay toàn bộ) ----
    const put = await req('PUT', `/products/${newId}`, { body: { name: 'Thước kẻ 30cm', price: 6000 } });
    check('PUT /products/:id: 200 và thay toàn bộ name + price', put.status === 200 && put.json.name === 'Thước kẻ 30cm' && put.json.price === 6000 && put.json.id === newId, show(put));

    const putMissing = await req('PUT', '/products/9999', { body: { name: 'Không tồn tại', price: 1000 } });
    const afterPutMissing = await req('GET', '/products');
    check(
      'PUT /products/9999: 404 và KHÔNG tạo mới ngầm (số product không đổi)',
      putMissing.status === 404 && isJson(putMissing) && Array.isArray(afterPutMissing.json) && afterPutMissing.json.length === seedCount + 2,
      `${show(putMissing)} | số product hiện tại ${afterPutMissing.json && afterPutMissing.json.length}`,
    );

    expect400('PUT thiếu price: 400 JSON (PUT phải thay toàn bộ)', await req('PUT', `/products/${newId}`, { body: { name: 'Chỉ có tên' } }));

    // ---- 7. PATCH (merge) ----
    const patched = await req('PATCH', `/products/${newId}`, { body: { price: 7500 } });
    check('PATCH /products/:id: 200, chỉ price đổi, name giữ nguyên', patched.status === 200 && patched.json.price === 7500 && patched.json.name === 'Thước kẻ 30cm', show(patched));

    expect400('PATCH body rỗng {}: 400 JSON', await req('PATCH', `/products/${newId}`, { body: {} }));
    check('PATCH /products/9999: 404 JSON', (await req('PATCH', '/products/9999', { body: { price: 1 } })).status === 404, 'expected 404');

    // ---- 8. DELETE ----
    const del = await req('DELETE', `/products/${newId}`);
    check('DELETE /products/:id: 200 hoặc 204', del.status === 200 || del.status === 204, show(del));

    const afterDel = await req('GET', `/products/${newId}`);
    check('Sau DELETE: GET /products/:id trả 404', afterDel.status === 404, show(afterDel));

    const delAgain = await req('DELETE', `/products/${newId}`);
    check('DELETE lần 2 cùng id: 404 JSON', delAgain.status === 404 && isJson(delAgain), show(delAgain));

    // ---- 9. id không được cấp lại ----
    const reCreate = await req('POST', '/products', { body: { name: 'Gôm tẩy', price: 2500 } });
    check(
      'Sau DELETE: id mới không bị cấp lại (id mới > id đã xoá)',
      reCreate.status === 201 && reCreate.json.id > newId,
      `id vừa xoá ${newId}, id mới ${reCreate.json && reCreate.json.id}`,
    );

    // ---- 10. route không tồn tại ----
    const unknown = await req('GET', '/khong-co');
    check('GET /khong-co: 404 JSON', unknown.status === 404 && isJson(unknown), show(unknown));
    // ---- 11. biên: method sai, dấu / cuối, body rỗng hoặc là mảng ----
    const delCollection = await req('DELETE', '/products');
    check(
      'DELETE /products (thiếu id): 405 kèm header Allow',
      delCollection.status === 405 && /GET/.test(delCollection.allow || ''),
      `status ${delCollection.status}, allow ${delCollection.allow}`,
    );

    const slash = await req('GET', '/products/');
    check('GET /products/ (dấu / cuối): 200 giống /products', slash.status === 200 && Array.isArray(slash.json), show(slash));

    expect400('POST body rỗng: 400 JSON', await req('POST', '/products', { raw: '' }));
    expect400('POST body là mảng []: 400 JSON', await req('POST', '/products', { raw: '[]' }));
    expect400(
      'PUT /products/9999 thiếu price: 400 JSON (validate input trước khi kiểm tra tồn tại)',
      await req('PUT', '/products/9999', { body: { name: 'Chỉ có tên' } }),
    );
  } finally {
    child.kill();
  }

  const total = pass + fails.length;
  console.log(`\nPASS ${pass}, FAIL ${fails.length}  (tổng ${total} bước)`);
  if (crash.trim()) console.log(`\nstderr của server:\n${crash.trim()}`);
  process.exit(fails.length === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
