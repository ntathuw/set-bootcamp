// http-util.js — tiện ích HTTP dùng chung, KHÔNG phải một tầng trong kiến trúc.
// Ở đây chỉ có: kiểu lỗi có status, hàm ghi response, hàm parse số nguyên dương.
'use strict';

class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    Object.assign(this, extra); // ví dụ { allow: ['GET', 'POST'] } cho 405
  }
}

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

// Chỉ nhận số nguyên dương dạng thập phân chuẩn: chặn "0x2", "1e0", "2.5", " 2", "01", "-1".
function parsePositiveInt(raw) {
  if (typeof raw !== 'string' || !/^[1-9][0-9]*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

module.exports = { HttpError, sendJson, sendNoContent, parsePositiveInt };
