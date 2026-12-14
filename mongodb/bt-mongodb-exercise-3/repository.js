// repository.js — TẦNG 5: nghiệp vụ. Snapshot giá khi tạo đơn, tính tiền, validate mã/khách/hàng.
'use strict';

const { HttpError } = require('./http-util');

function readCode(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, `${field} phải là chuỗi không rỗng`);
  return value.trim().toUpperCase();
}

function readText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, `${field} phải là chuỗi không rỗng`);
  return value.trim();
}

function readNonNegative(value, field) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new HttpError(400, `${field} phải là số >= 0`);
  return value;
}

function createRepository({ dataSource }) {
  return {
    // ---------- products ----------
    async listProducts() {
      return dataSource.listProducts();
    },

    async createProduct(body) {
      const product = {
        code: readCode(body.code, 'code'),
        name: readText(body.name, 'name'),
        price: readNonNegative(body.price, 'price'),
        stock: body.stock === undefined ? 0 : body.stock,
      };
      if (!Number.isInteger(product.stock) || product.stock < 0) throw new HttpError(400, 'stock phải là số nguyên >= 0');
      return dataSource.insertProduct(product);
    },

    // ---------- customers ----------
    async listCustomers() {
      return dataSource.listCustomers();
    },

    async createCustomer(body) {
      const customer = {
        id: await dataSource.allocateId('customers'),
        code: readCode(body.code, 'code'),
        name: readText(body.name, 'name'),
        phone: body.phone === undefined ? null : readText(body.phone, 'phone'),
      };
      return dataSource.insertCustomer(customer);
    },

    // ---------- orders ----------
    // Điểm cốt lõi: items lưu name + price TẠI THỜI ĐIỂM MUA, không tham chiếu giá hiện tại của product.
    async createOrder(body) {
      const code = readCode(body.code, 'code');
      const customerId = body.customerId;
      if (!Number.isInteger(customerId) || customerId <= 0) throw new HttpError(400, 'customerId phải là số nguyên dương');

      const items = body.items;
      if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'items phải là mảng có ít nhất 1 dòng hàng');

      const customer = await dataSource.findCustomerById(customerId);
      if (!customer) throw new HttpError(404, 'Không có customer này');

      const wanted = items.map((item, index) => {
        if (!item || typeof item !== 'object') throw new HttpError(400, `items[${index}] phải là object`);
        const productCode = readCode(item.productCode, `items[${index}].productCode`);
        if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
          throw new HttpError(400, `items[${index}].quantity phải là số nguyên dương`);
        }
        return { productCode, quantity: item.quantity };
      });

      const products = await dataSource.findProductsByCodes(wanted.map((w) => w.productCode));
      const byCode = new Map(products.map((p) => [p.code, p]));

      const snapshot = wanted.map((w) => {
        const product = byCode.get(w.productCode);
        if (!product) throw new HttpError(404, `Không có product ${w.productCode}`);
        return {
          productCode: product.code,
          name: product.name, // snapshot
          price: product.price, // snapshot: giá lúc mua
          quantity: w.quantity,
        };
      });

      const totalAmount = snapshot.reduce((sum, item) => sum + item.price * item.quantity, 0);

      return dataSource.insertOrder({
        code,
        customerId,
        items: snapshot,
        totalAmount,
        createdAt: new Date(),
      });
    },

    async listOrders(query = {}) {
      const page = query.page;
      const limit = query.limit || 10;

      if (!page) {
        return { items: await dataSource.findOrders({ skip: 0, limit: 100 }) };
      }

      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([dataSource.findOrders({ skip, limit }), dataSource.countOrders()]);
      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    },

    async getOrder(code) {
      const order = await dataSource.findOrderWithCustomer(readCode(code, 'code'));
      if (!order) throw new HttpError(404, 'Không có đơn này');
      return order;
    },

    async reportPerOrder() {
      return dataSource.reportPerOrder();
    },

    async reportBuckets() {
      return dataSource.reportBuckets();
    },

    async explainOrder(code) {
      return dataSource.explainOrderByCode(readCode(code, 'code'));
    },
  };
}

module.exports = { createRepository };
