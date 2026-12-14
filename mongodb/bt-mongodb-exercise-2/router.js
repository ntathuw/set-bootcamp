// router.js — TẦNG 2: chỉ map (method + path) sang controller.
'use strict';

const ROUTES = [
  { method: 'GET', path: '/products', action: 'listProducts' },
  { method: 'POST', path: '/products', action: 'createProduct' },
  { method: 'GET', path: '/products/explain', action: 'explainProducts' },
  { method: 'GET', path: '/products/:id', action: 'getProduct' },
  { method: 'PUT', path: '/products/:id', action: 'replaceProduct' },
  { method: 'PATCH', path: '/products/:id', action: 'patchProduct' },
  { method: 'DELETE', path: '/products/:id', action: 'deleteProduct' },
  { method: 'PATCH', path: '/products/:id/stock', action: 'patchStock' },
  // restore không có body: đánh dấu để middleware không đòi JSON body
  { method: 'POST', path: '/products/:id/restore', action: 'restoreProduct', noBody: true },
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
        return { handler, params, allow: null, noBody: route.noBody === true };
      }

      return allow ? { handler: null, params: null, allow } : null;
    },
  };
}

module.exports = { createRouter, ROUTES };
