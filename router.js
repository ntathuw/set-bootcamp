// router.js — TẦNG 2: chỉ map (method + path) sang controller.
'use strict';

const ROUTES = [
  { method: 'GET', path: '/products', action: 'listProducts' },
  { method: 'POST', path: '/products', action: 'createProduct' },
  { method: 'GET', path: '/customers', action: 'listCustomers' },
  { method: 'POST', path: '/customers', action: 'createCustomer' },
  { method: 'GET', path: '/orders', action: 'listOrders' },
  { method: 'POST', path: '/orders', action: 'createOrder' },
  { method: 'GET', path: '/orders/:code/explain', action: 'explainOrder' },
  { method: 'GET', path: '/orders/:code', action: 'getOrder' },
  { method: 'GET', path: '/reports/orders', action: 'reportPerOrder' },
  { method: 'GET', path: '/reports/order-buckets', action: 'reportBuckets' },
];

function splitPath(pathname) {
  return pathname.split('/').filter((part) => part !== '');
}

function decodeSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function matchSegments(patternParts, parts) {
  if (patternParts.length !== parts.length) return null;

  const params = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const pattern = patternParts[i];
    if (pattern.startsWith(':')) {
      params[pattern.slice(1)] = decodeSegment(parts[i]);
      continue;
    }
    if (pattern !== parts[i]) return null;
  }
  return params;
}

function createRouter(controllers) {
  return {
    match(method, pathname) {
      const parts = splitPath(pathname);
      let allow = null;

      for (const route of ROUTES) {
        const params = matchSegments(splitPath(route.path), parts);
        if (!params) continue;

        if (route.method !== method) {
          allow = allow || [];
          allow.push(route.method);
          continue;
        }

        const handler = controllers[route.action];
        if (typeof handler !== 'function') throw new Error(`Router trỏ tới controller không tồn tại: ${route.action}`);
        return { handler, params, allow: null, noBody: false };
      }

      return allow ? { handler: null, params: null, allow } : null;
    },
  };
}

module.exports = { createRouter, ROUTES };
