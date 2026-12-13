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

function notFound(res) {
  sendJson(res, 404, { message: 'Không tìm thấy route' });
}

function methodNotAllowed(res, allow) {
  res.setHeader('Allow', allow.join(', '));
  sendJson(res, 405, { message: 'Method không được hỗ trợ cho route này' });
}

// ---------- server ----------

const server = http.createServer((req, res) => {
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
      return methodNotAllowed(res, ['GET']);
    }

    const id = parseId(decodeSegment(rawId));
    if (id === null) throw httpError(400, 'id phải là số nguyên dương');

    if (req.method === 'GET') return getProduct(res, id);
    return methodNotAllowed(res, ['GET']);
  } catch (err) {
    fail(res, err);
  }
});

server.listen(PORT, () => {
  console.log(`Server Node thuần đang chạy ở http://localhost:${PORT}`);
});
