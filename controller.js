// controller.js — TẦNG 4: gọi repository, quyết định status + shape JSON. Không biết Mongo.
'use strict';

const { HttpError, sendJson, sendNoContent } = require('./http-util');

function createController({ repository }) {
  return {
    // Có page -> { data, page, limit, total, totalPages }. Không có page -> mảng (client cũ vẫn chạy).
    async listProducts(req, res) {
      const result = await repository.list(req.filters);

      if (!result.paginated) {
        sendJson(res, 200, result.items);
        return;
      }

      sendJson(res, 200, {
        data: result.items,
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      });
    },

    async getProduct(req, res) {
      const product = await repository.get(req.params.id);
      if (!product) throw new HttpError(404, 'Không có product này');
      sendJson(res, 200, product);
    },

    async createProduct(req, res) {
      sendJson(res, 201, await repository.create(req.body));
    },

    async replaceProduct(req, res) {
      sendJson(res, 200, await repository.replace(req.params.id, req.body));
    },

    async patchProduct(req, res) {
      sendJson(res, 200, await repository.patch(req.params.id, req.body));
    },

    async deleteProduct(req, res) {
      await repository.remove(req.params.id); // soft delete
      sendNoContent(res);
    },

    async restoreProduct(req, res) {
      sendJson(res, 200, await repository.restore(req.params.id));
    },

    async patchStock(req, res) {
      sendJson(res, 200, await repository.changeStock(req.params.id, req.body.change));
    },

    // Trả về explain("executionStats") để chứng minh truy vấn dùng index, không quét cả collection.
    async explainProducts(req, res) {
      sendJson(res, 200, await repository.explain(req.filters));
    },
  };
}

module.exports = { createController };
