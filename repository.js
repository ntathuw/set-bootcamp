// repository.js — TẦNG 5: nghiệp vụ. Dựng filter/sort từ query, validate dữ liệu, giữ luật id.
// Không biết Mongo (data-source lo), không ghi response HTTP (controller lo).
'use strict';

const { HttpError } = require('./http-util');

const SORTABLE = { price: 'price', name: 'name', stock: 'stock', id: 'id' };
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function readName(body) {
  if (typeof body.name !== 'string' || body.name.trim() === '') throw new HttpError(400, 'name phải là chuỗi không rỗng');
  return body.name.trim();
}

function readNumber(value, field, { min = 0 } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min) {
    throw new HttpError(400, `${field} phải là số >= ${min}`);
  }
  return value;
}

function readStock(value) {
  if (!Number.isInteger(value) || value < 0) throw new HttpError(400, 'stock phải là số nguyên >= 0');
  return value;
}

function readCategory(value) {
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, 'category phải là chuỗi không rỗng');
  return value.trim().toLowerCase();
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createRepository({ dataSource }) {
  async function ensureExists(id) {
    const found = await dataSource.findById(id);
    if (!found) throw new HttpError(404, 'Không có product này');
    return found;
  }

  // query ở đây đã được middleware validate: số đã là number, mảng đã tách.
  function buildFilter(query = {}) {
    const filter = {};

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.price = {};
      if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
      if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
    }

    if (query.category && query.category.length) filter.category = { $in: query.category };

    if (query.excludeCategory && query.excludeCategory.length) {
      // 1 giá trị thì dùng $ne đúng như đề; nhiều giá trị mới cần $nin.
      filter.category = query.excludeCategory.length === 1
        ? { ...(filter.category || {}), $ne: query.excludeCategory[0] }
        : { ...(filter.category || {}), $nin: query.excludeCategory };
    }

    if (query.inStock !== undefined) filter.stock = query.inStock ? { $gt: 0 } : { $lte: 0 };

    if (query.q) filter.name = { $regex: escapeRegex(query.q), $options: 'i' };

    return filter;
  }

  function buildSort(query = {}) {
    const field = SORTABLE[query.sort || 'id'];
    const direction = query.order === 'desc' ? -1 : 1;
    return { [field]: direction };
  }

  return {
    // Không có page -> trả mảng (giữ tương thích client cũ). Có page -> kèm tổng số.
    async list(query = {}) {
      const filter = buildFilter(query);
      const sort = buildSort(query);

      if (!query.page) {
        return { items: await dataSource.find(filter, { sort, limit: query.limit || 0 }), paginated: false };
      }

      const limit = query.limit || DEFAULT_LIMIT;
      const skip = (query.page - 1) * limit;
      const [items, total] = await Promise.all([
        dataSource.find(filter, { sort, skip, limit }),
        dataSource.count(filter),
      ]);
      return { items, total, page: query.page, limit, totalPages: Math.ceil(total / limit), paginated: true };
    },

    async get(id) {
      return dataSource.findById(id);
    },

    async create(body) {
      const name = readName(body);
      const price = readNumber(body.price, 'price');
      const cost = body.cost === undefined ? 0 : readNumber(body.cost, 'cost');
      const stock = body.stock === undefined ? 0 : readStock(body.stock);
      const category = body.category === undefined ? 'khac' : readCategory(body.category);

      const product = { id: await dataSource.allocateId(), name, price, cost, stock, category };
      return dataSource.insert(product);
    },

    // PUT = thay toàn bộ: bắt buộc đủ name + price; cost/stock/category thiếu thì về mặc định.
    async replace(id, body) {
      const name = readName(body);
      const price = readNumber(body.price, 'price');
      const cost = body.cost === undefined ? 0 : readNumber(body.cost, 'cost');
      const stock = body.stock === undefined ? 0 : readStock(body.stock);
      const category = body.category === undefined ? 'khac' : readCategory(body.category);

      await ensureExists(id);
      return dataSource.replace(id, { id, name, price, cost, stock, category });
    },

    // PATCH = merge: chỉ field có mặt trong body bị đổi.
    async patch(id, body) {
      const fields = {};
      if (body.name !== undefined) fields.name = readName(body);
      if (body.price !== undefined) fields.price = readNumber(body.price, 'price');
      if (body.cost !== undefined) fields.cost = readNumber(body.cost, 'cost');
      if (body.stock !== undefined) fields.stock = readStock(body.stock);
      if (body.category !== undefined) fields.category = readCategory(body.category);
      if (Object.keys(fields).length === 0) throw new HttpError(400, 'PATCH cần ít nhất name, price, cost, stock hoặc category');

      await ensureExists(id);
      await dataSource.setFields(id, fields);
      return dataSource.findById(id);
    },

    // Đổi tồn: change âm là trừ. Không cho trừ quá tồn (409), không cho change = 0.
    async changeStock(id, change) {
      if (!Number.isInteger(change) || change === 0) throw new HttpError(400, 'change phải là số nguyên khác 0');

      await ensureExists(id);
      const result = await dataSource.adjustStock(id, change);
      if (result.matchedCount === 0) throw new HttpError(409, 'Không đủ tồn để trừ');

      return dataSource.findById(id);
    },

    async remove(id) {
      await ensureExists(id);
      const result = await dataSource.softDelete(id);
      if (result.matchedCount === 0) throw new HttpError(404, 'Không có product này');
    },

    async restore(id) {
      const existing = await dataSource.findById(id, { includeDeleted: true });
      if (!existing) throw new HttpError(404, 'Không có product này');
      if (existing.deleted !== true) throw new HttpError(409, 'Product chưa bị xoá');

      await dataSource.restore(id);
      return dataSource.findById(id);
    },

    async explain(query = {}) {
      return dataSource.explain(buildFilter(query), { sort: buildSort(query) });
    },
  };
}

module.exports = { createRepository, buildFilterForTest: null, DEFAULT_LIMIT, MAX_LIMIT, SORTABLE };
