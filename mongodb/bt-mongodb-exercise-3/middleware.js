// middleware.js — TẦNG 3: parse URL, khớp route, token, parse body, validate query/params, dispatch.
'use strict';

const { URL } = require('node:url');
const { HttpError, sendJson, parsePositiveInt } = require('./http-util');

const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH']);
const METHODS_WITH_TOKEN = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const MAX_LIMIT = 100;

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

// Chỉ page/limit là query có nghĩa ở bài này; sai kiểu thì 400.
function parseListQuery(searchParams) {
  const filters = {};

  const page = searchParams.get('page');
  if (page !== null) {
    const value = parsePositiveInt(page);
    if (value === null) throw new HttpError(400, 'page phải là số nguyên >= 1');
    filters.page = value;
  }

  const limit = searchParams.get('limit');
  if (limit !== null) {
    const value = parsePositiveInt(limit);
    if (value === null || value > MAX_LIMIT) throw new HttpError(400, `limit phải là số nguyên trong 1..${MAX_LIMIT}`);
    filters.limit = value;
  }

  return filters;
}

function createPipeline({ config, router }) {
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

  function matchRoute(req, res, next) {
    const matched = router.match(req.method, req.pathname);
    if (!matched) throw new HttpError(404, 'Không tìm thấy route');
    if (!matched.handler) throw new HttpError(405, 'Method không được hỗ trợ cho route này', { allow: matched.allow });
    req.route = matched;
    next();
  }

  function requireToken(req, res, next) {
    if (!config.apiToken) return next();
    if (!METHODS_WITH_TOKEN.has(req.method)) return next();

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    if (token !== config.apiToken) throw new HttpError(401, 'Thiếu hoặc sai token');
    next();
  }

  async function parseBody(req, res, next) {
    if (!METHODS_WITH_BODY.has(req.method)) return next();
    req.body = await readJsonBody(req, config.maxBodyBytes);
    next();
  }

  function validateRequest(req, res, next) {
    req.params = { ...req.route.params };
    req.filters = parseListQuery(req.query);
    next();
  }

  function dispatch(req, res, next) {
    return req.route.handler(req, res, next);
  }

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
    if (!stage) return;

    try {
      const out = stage(req, res, next);
      if (out && typeof out.then === 'function') out.catch(finish);
    } catch (error) {
      finish(error);
    }
  };

  next();
}

module.exports = { createPipeline, runPipeline, parseListQuery };
