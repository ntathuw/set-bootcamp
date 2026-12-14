// controller.js — TẦNG 4: gọi repository, quyết định status + shape JSON.
'use strict';

const { HttpError, sendJson } = require('./http-util');

function createController({ repository }) {
  return {
    async listProducts(req, res) {
      sendJson(res, 200, await repository.listProducts());
    },

    async createProduct(req, res) {
      sendJson(res, 201, await repository.createProduct(req.body));
    },

    async listCustomers(req, res) {
      sendJson(res, 200, await repository.listCustomers());
    },

    async createCustomer(req, res) {
      sendJson(res, 201, await repository.createCustomer(req.body));
    },

    async createOrder(req, res) {
      sendJson(res, 201, await repository.createOrder(req.body));
    },

    async listOrders(req, res) {
      const result = await repository.listOrders(req.filters);

      if (!result.page) {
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

    async getOrder(req, res) {
      sendJson(res, 200, await repository.getOrder(req.params.code));
    },

    async reportPerOrder(req, res) {
      sendJson(res, 200, await repository.reportPerOrder());
    },

    async reportBuckets(req, res) {
      sendJson(res, 200, await repository.reportBuckets());
    },

    async explainOrder(req, res) {
      sendJson(res, 200, await repository.explainOrder(req.params.code));
    },
  };
}

module.exports = { createController };
