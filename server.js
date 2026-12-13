// bt-node-crud-products — CRUD products bằng Node.js thuần.
// Chỉ dùng http + url, dữ liệu là mảng in-memory, không Express, không thư viện ngoài.
'use strict';

const http = require('node:http');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT) || 3000;

// Dữ liệu in-memory. nextId tách riêng khỏi mảng để id không bao giờ bị cấp lại sau DELETE.
const products = [
  { id: 1, name: 'Bút bi xanh', price: 5000 },
  { id: 2, name: 'Vở ô ly 96 trang', price: 12000 },
];
let nextId = 3;

// ---------- tiện ích response ----------

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendNoContent(res) {
  res.writeHead(204);
  res.end();
}

// Lỗi có status để handler cuối biết trả mã gì; lỗi không phải HttpError thì coi là 500.
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function fail(res, err) {
  const status = err.status && err.status >= 400 ? err.status : 500;
  if (status >= 500) console.error(err);
  if (res.headersSent) {
    res.end();
    return;
  }
  sendJson(res, status, { message: status >= 500 ? 'Lỗi server' : err.message });
}

// Chỉ nhận id là số nguyên dương dạng thập phân chuẩn.
// Chặn: "0x2", "1e0", "2.5", " 2", "01", "-1", "abc" -> trả 400, không đoán ý người gọi.
function parseId(raw) {
  if (!/^[1-9][0-9]*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

function decodeSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

const MAX_BODY_BYTES = 1024 * 1024;

// ---------- tiện ích request ----------

// Đọc body và parse JSON. Mọi lỗi đều thành HttpError 400/413 để server không bao giờ chết vì input.
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    const settle = (fn, arg) => {
      if (settled) return;
      settled = true;
      fn(arg);
    };

    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        settle(reject, httpError(413, 'Body quá lớn (tối đa 1MB)'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (raw === '') return settle(reject, httpError(400, 'Body không được rỗng'));

      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return settle(reject, httpError(400, 'Body không phải JSON hợp lệ'));
      }

      if (data === null || typeof data !== 'object' || Array.isArray(data)) {
        return settle(reject, httpError(400, 'Body phải là một object'));
      }
      settle(resolve, data);
    });

    req.on('error', (err) => settle(reject, err));
  });
}

// ---------- validate ----------

function readName(body) {
  if (typeof body.name !== 'string' || body.name.trim() === '') {
    throw httpError(400, 'name phải là chuỗi không rỗng');
  }
  return body.name.trim();
}

function readPrice(body) {
  if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) {
    throw httpError(400, 'price phải là số >= 0');
  }
  return body.price;
}

// ---------- route ----------

function listProducts(res, url) {
  const rawLimit = url.searchParams.get('limit');
  let items = products;
  if (rawLimit !== null) {
    if (!/^[1-9][0-9]*$/.test(rawLimit)) {
      throw httpError(400, 'limit phải là số nguyên dương');
    }
    items = products.slice(0, Number(rawLimit));
  }
  sendJson(res, 200, items);
}

function getProduct(res, id) {
  const product = products.find((p) => p.id === id);
  if (!product) throw httpError(404, 'Không có product này');
  sendJson(res, 200, product);
}

async function createProduct(req, res) {
  const body = await readBody(req);

  // Validate xong mới cấp id: request sai không được "ăn" mất một id.
  const name = readName(body);
  const price = readPrice(body);

  const product = { id: nextId, name, price };
  nextId += 1;
  products.push(product);

  sendJson(res, 201, product);
}

// PUT = thay toàn bộ: bắt buộc đủ name + price, không giữ lại field cũ.
async function replaceProduct(req, res, id) {
  const body = await readBody(req);
  const name = readName(body);
  const price = readPrice(body);

  const index = products.findIndex((p) => p.id === id);
  if (index === -1) throw httpError(404, 'Không có product này');

  const updated = { id, name, price };
  products[index] = updated;
  sendJson(res, 200, updated);
}

// PATCH = merge: chỉ field có mặt trong body mới bị đổi, phải có ít nhất 1 field.
async function patchProduct(req, res, id) {
  const body = await readBody(req);
  const hasName = body.name !== undefined;
  const hasPrice = body.price !== undefined;
  if (!hasName && !hasPrice) throw httpError(400, 'PATCH cần ít nhất name hoặc price');

  const index = products.findIndex((p) => p.id === id);
  if (index === -1) throw httpError(404, 'Không có product này');

  const merged = { ...products[index] };
  if (hasName) merged.name = readName(body);
  if (hasPrice) merged.price = readPrice(body);

  products[index] = merged;
  sendJson(res, 200, merged);
}

function notFound(res) {
  sendJson(res, 404, { message: 'Không tìm thấy route' });
}

function deleteProduct(res, id) {
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) throw httpError(404, 'Không có product này');

  products.splice(index, 1);
  // Không đụng tới nextId: id của product đã xoá không bao giờ được cấp lại.
  sendNoContent(res);
}

function methodNotAllowed(res, allow) {
  res.setHeader('Allow', allow.join(', '));
  sendJson(res, 405, { message: 'Method không được hỗ trợ cho route này' });
}

// ---------- server ----------

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    sendJson(res, 400, { message: 'URL không hợp lệ' });
    return;
  }

  // Bỏ dấu / cuối cho đồng nhất: /products/ và /products là một.
  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

  try {
    const segments = pathname.split('/').filter((s) => s !== '');
    const [resource, rawId] = segments;

    if (resource !== 'products' || segments.length > 2) {
      notFound(res);
      return;
    }

    if (segments.length === 1) {
      if (req.method === 'GET') return listProducts(res, url);
      if (req.method === 'POST') return await createProduct(req, res);
      return methodNotAllowed(res, ['GET', 'POST']);
    }

    const id = parseId(decodeSegment(rawId));
    if (id === null) throw httpError(400, 'id phải là số nguyên dương');

    if (req.method === 'GET') return getProduct(res, id);
    if (req.method === 'PUT') return await replaceProduct(req, res, id);
    if (req.method === 'PATCH') return await patchProduct(req, res, id);
    if (req.method === 'DELETE') return deleteProduct(res, id);
    return methodNotAllowed(res, ['GET', 'PUT', 'PATCH', 'DELETE']);
  } catch (err) {
    fail(res, err);
  }
});

server.listen(PORT, () => {
  console.log(`Server Node thuần đang chạy ở http://localhost:${PORT}`);
});
