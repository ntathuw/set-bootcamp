// router.js — TẦNG 2: chỉ map (method + path) sang controller.
// Việc KHÔNG phải của nó: parse JSON, validate, biết repository tồn tại.
'use strict';

const ROUTES = [
  { method: 'GET', path: '/products', action: 'listProducts' },
  { method: 'POST', path: '/products', action: 'createProduct' },
  { method: 'GET', path: '/products/:id', action: 'getProduct' },
  { method: 'PUT', path: '/products/:id', action: 'replaceProduct' },
  { method: 'PATCH', path: '/products/:id', action: 'patchProduct' },
  { method: 'DELETE', path: '/products/:id', action: 'deleteProduct' },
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

// So khớp từng đoạn path; đoạn bắt đầu bằng ':' là tham số, trả về { id: '3' }.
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
    // Trả về:
    //   { handler, params }            -> khớp method + path
    //   { handler: null, allow: [...] } -> path có thật nhưng method sai (405)
    //   null                            -> không có path nào khớp (404)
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
        if (typeof handler !== 'function') {
          throw new Error(`Router trỏ tới controller không tồn tại: ${route.action}`);
        }
        return { handler, params, allow: null };
      }

      return allow ? { handler: null, params: null, allow } : null;
    },
  };
}

module.exports = { createRouter, ROUTES };
