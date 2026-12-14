// repository.js — TẦNG 5: nghiệp vụ.
// Việc của nó: validate dữ liệu nghiệp vụ (name/price), cấp id, quyết định product có tồn tại.
// Việc KHÔNG phải của nó: biết dữ liệu nằm ở đâu (data-source lo), và ghi response HTTP (controller lo).
'use strict';

const { HttpError } = require('./http-util');

function readName(body) {
  if (typeof body.name !== 'string' || body.name.trim() === '') {
    throw new HttpError(400, 'name phải là chuỗi không rỗng');
  }
  return body.name.trim();
}

function readPrice(body) {
  if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) {
    throw new HttpError(400, 'price phải là số >= 0');
  }
  return body.price;
}

function createRepository({ dataSource }) {
  function ensureExists(id) {
    if (!dataSource.findById(id)) throw new HttpError(404, 'Không có product này');
  }

  return {
    list({ limit } = {}) {
      const items = dataSource.all();
      return limit ? items.slice(0, limit) : items;
    },

    get(id) {
      return dataSource.findById(id); // null thì controller quyết định 404
    },

    create(body) {
      // Validate trước khi cấp id: request sai không được "ăn" mất một id.
      const name = readName(body);
      const price = readPrice(body);

      const product = { id: dataSource.allocateId(), name, price };
      return dataSource.insert(product);
    },

    // PUT = thay toàn bộ: bắt buộc đủ name + price.
    replace(id, body) {
      const name = readName(body);
      const price = readPrice(body);

      ensureExists(id);
      return dataSource.replace(id, { id, name, price });
    },

    // PATCH = merge: chỉ field có mặt trong body bị đổi, phải có ít nhất 1 field.
    patch(id, body) {
      const hasName = body.name !== undefined;
      const hasPrice = body.price !== undefined;
      if (!hasName && !hasPrice) throw new HttpError(400, 'PATCH cần ít nhất name hoặc price');

      ensureExists(id);

      const merged = { ...dataSource.findById(id) };
      if (hasName) merged.name = readName(body);
      if (hasPrice) merged.price = readPrice(body);

      return dataSource.replace(id, merged);
    },

    remove(id) {
      ensureExists(id);
      dataSource.remove(id);
    },
  };
}

module.exports = { createRepository };
