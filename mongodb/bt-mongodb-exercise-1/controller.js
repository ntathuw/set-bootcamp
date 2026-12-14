// controller.js — TẦNG 4: đọc request, gọi repository, quyết định status + body.
// Bản Mongo: mọi hàm thành async/await, status code giữ nguyên 100% so với bản JSON.
'use strict';

const { HttpError, sendJson, sendNoContent } = require('./http-util');

function createController({ repository }) {
  return {
    async listProducts(req, res) {
      sendJson(res, 200, await repository.list({ limit: req.limit }));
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
      await repository.remove(req.params.id);
      sendNoContent(res);
    },
  };
}

module.exports = { createController };
