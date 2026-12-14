// controller.js — TẦNG 4: đọc request đã được middleware chuẩn bị, gọi repository,
// quyết định status + body trả về.
// Việc KHÔNG phải của nó: đọc thẳng mảng dữ liệu (phải qua repository), parse JSON (middleware lo).
'use strict';

const { HttpError, sendJson, sendNoContent } = require('./http-util');

function createController({ repository }) {
  return {
    listProducts(req, res) {
      sendJson(res, 200, repository.list({ limit: req.limit }));
    },

    getProduct(req, res) {
      const product = repository.get(req.params.id);
      if (!product) throw new HttpError(404, 'Không có product này');
      sendJson(res, 200, product);
    },

    createProduct(req, res) {
      sendJson(res, 201, repository.create(req.body));
    },

    replaceProduct(req, res) {
      sendJson(res, 200, repository.replace(req.params.id, req.body));
    },

    patchProduct(req, res) {
      sendJson(res, 200, repository.patch(req.params.id, req.body));
    },

    deleteProduct(req, res) {
      repository.remove(req.params.id);
      sendNoContent(res);
    },
  };
}

module.exports = { createController };
