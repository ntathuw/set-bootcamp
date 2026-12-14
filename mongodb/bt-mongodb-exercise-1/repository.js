// repository.js — TẦNG 5: nghiệp vụ. Bản Mongo: mọi hàm thành async, validate và luật id giữ nguyên.
// Việc KHÔNG phải của nó: biết dữ liệu nằm trong Mongo hay JSON (data-source lo), ghi response HTTP (controller lo).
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
  async function ensureExists(id) {
    const found = await dataSource.findById(id);
    if (!found) throw new HttpError(404, 'Không có product này');
    return found;
  }

  return {
    async list({ limit } = {}) {
      const items = await dataSource.all();
      return limit ? items.slice(0, limit) : items;
    },

    async get(id) {
      return dataSource.findById(id); // null thì controller quyết định 404
    },

    async create(body) {
      // Validate trước khi cấp id: request sai không được "ăn" mất một id trong counters.
      const name = readName(body);
      const price = readPrice(body);

      const product = { id: await dataSource.allocateId(), name, price };
      return dataSource.insert(product);
    },

    // PUT = thay toàn bộ: bắt buộc đủ name + price.
    async replace(id, body) {
      const name = readName(body);
      const price = readPrice(body);

      await ensureExists(id);
      return dataSource.replace(id, { id, name, price });
    },

    // PATCH = merge: chỉ field có mặt trong body bị đổi, phải có ít nhất 1 field.
    async patch(id, body) {
      const hasName = body.name !== undefined;
      const hasPrice = body.price !== undefined;
      if (!hasName && !hasPrice) throw new HttpError(400, 'PATCH cần ít nhất name hoặc price');

      const current = await ensureExists(id);

      const merged = { ...current };
      if (hasName) merged.name = readName(body);
      if (hasPrice) merged.price = readPrice(body);

      return dataSource.replace(id, merged);
    },

    async remove(id) {
      await ensureExists(id);
      await dataSource.remove(id);
    },
  };
}

module.exports = { createRepository };
