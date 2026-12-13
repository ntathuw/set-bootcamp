// middleware.js — TẦNG 3: chuỗi xử lý trước controller.
// Nhiệm vụ: parse URL, khớp route, kiểm token, parse body, validate tham số, và error handler cuối.
// Các tầng nối với nhau bằng next(): next() = đi tiếp, next(err) = nhảy thẳng tới error handler.
'use strict';

const { URL } = require('node:url');
const { HttpError, sendJson, parsePositiveInt } = require('./http-util');

const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH']); // DELETE không có body
const METHODS_WITH_TOKEN = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Đọc body rồi parse JSON. Mọi lỗi thành HttpError để server không bao giờ chết vì input của client.
function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    const settle = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };

    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > maxBytes) {
        settle(reject, new HttpError(413, 'Body quá lớn'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (raw === '') return settle(reject, new HttpError(400, 'Body không được rỗng'));

      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return settle(reject, new HttpError(400, 'Body không phải JSON hợp lệ'));
      }

      if (data === null || typeof data !== 'object' || Array.isArray(data)) {
        return settle(reject, new HttpError(400, 'Body phải là một object'));
      }
      settle(resolve, data);
    });

    req.on('error', (err) => settle(reject, err));
  });
}

function createPipeline({ config, router }) {
  // (1) URL -> req.pathname + req.query
  function parseRequest(req, res, next) {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      req.pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
      req.query = url.searchParams;
    } catch {
      throw new HttpError(400, 'URL không hợp lệ');
    }
    next();
  }

  // (2) khớp route: 404 nếu không có path, 405 nếu path có mà method sai.
  // Cố ý làm TRƯỚC khi đọc body để giữ đúng contract bài 1: path sai thì 404, không bị lỗi body chen ngang.
  function matchRoute(req, res, next) {
    const matched = router.match(req.method, req.pathname);
    if (!matched) throw new HttpError(404, 'Không tìm thấy route');
    if (!matched.handler) {
      throw new HttpError(405, 'Method không được hỗ trợ cho route này', { allow: matched.allow });
    }
    req.route = matched;
    next();
  }

  // (3) token: chỉ bật khi config.apiToken có giá trị, nên mặc định contract giống hệt bài 1.
  function requireToken(req, res, next) {
    if (!config.apiToken) return next();
    if (!METHODS_WITH_TOKEN.has(req.method)) return next();

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    if (token !== config.apiToken) throw new HttpError(401, 'Thiếu hoặc sai token');
    next();
  }

  // (4) parse body: chỉ với method thật sự có body
  async function parseBody(req, res, next) {
    if (!METHODS_WITH_BODY.has(req.method)) return next();
    req.body = await readJsonBody(req, config.maxBodyBytes);
    next();
  }

  // (5) validate tham số: id trên path, limit trên query. "3" -> 3, còn "0x2" -> 400.
  function validateRequest(req, res, next) {
    const params = { ...req.route.params };
    if (params.id !== undefined) {
      const id = parsePositiveInt(params.id);
      if (id === null) throw new HttpError(400, 'id phải là số nguyên dương');
      params.id = id;
    }
    req.params = params;

    const rawLimit = req.query.get('limit');
    if (rawLimit !== null) {
      const limit = parsePositiveInt(rawLimit);
      if (limit === null) throw new HttpError(400, 'limit phải là số nguyên dương');
      req.limit = limit;
    }

    next();
  }

  // (6) giao cho controller. Controller có thể async, runPipeline sẽ bắt lỗi.
  function dispatch(req, res, next) {
    return req.route.handler(req, res, next);
  }

  // Error handler cuối chuỗi. Đủ 4 tham số (err, req, res, next) để giống error middleware của Express;
  // tham số next ở đây không dùng, giữ lại đúng chữ ký.
  function errorHandler(err, req, res, next) {
    if (res.writableEnded) return;

    const status = err.status >= 400 && err.status < 600 ? err.status : 500;
    if (status >= 500) console.error(err);
    if (err.allow) res.setHeader('Allow', err.allow.join(', '));
    if (res.headersSent) {
      res.end();
      return;
    }
    sendJson(res, status, { message: status >= 500 ? 'Lỗi server' : err.message });
  }

  return {
    stages: [parseRequest, matchRoute, requireToken, parseBody, validateRequest, dispatch],
    errorHandler,
  };
}

// Chạy chuỗi middleware kiểu Express. Mỗi stage nhận (req, res, next).
// next() -> stage kế tiếp; next(err) -> bỏ qua phần còn lại, đi thẳng tới error handler cuối.
function runPipeline(stages, errorHandler, req, res) {
  let index = -1;
  let failed = false;

  const finish = (err) => {
    if (failed) return;
    failed = true;
    errorHandler(err, req, res, () => {});
  };

  const next = (err) => {
    if (failed) return;
    if (err) {
      finish(err);
      return;
    }

    index += 1;
    const stage = stages[index];
    if (!stage) return; // hết chuỗi: controller đã trả response

    try {
      const out = stage(req, res, next);
      if (out && typeof out.then === 'function') out.catch(finish);
    } catch (error) {
      finish(error);
    }
  };

  next();
}

module.exports = { createPipeline, runPipeline };
