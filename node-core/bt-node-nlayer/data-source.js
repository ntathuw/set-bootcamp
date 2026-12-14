// data-source.js — TẦNG 6: nơi DUY NHẤT chạm vào dữ liệu.
// Bên trên (repository) chỉ thấy một interface chung, không biết dữ liệu nằm ở mảng trong RAM
// hay ở file JSON. Đổi nguồn dữ liệu = đổi hàm createDataSource, không sửa tầng nào khác.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const SEED_PRODUCTS = [
  { id: 1, name: 'Bút bi xanh', price: 5000 },
  { id: 2, name: 'Vở ô ly 96 trang', price: 12000 },
];
const SEED_NEXT_ID = 3;

// Interface mà cả 2 nguồn dữ liệu phải có:
//   all() / findById(id) / insert(product) / replace(id, product) / remove(id) / allocateId()

function createMemoryDataSource() {
  let products = SEED_PRODUCTS.map((p) => ({ ...p }));
  let nextId = SEED_NEXT_ID;

  return {
    name: 'memory',
    // Trả bản sao: tầng trên không thể sửa thẳng vào mảng dữ liệu.
    all: () => products.map((p) => ({ ...p })),
    findById: (id) => {
      const found = products.find((p) => p.id === id);
      return found ? { ...found } : null;
    },
    insert: (product) => {
      const stored = { ...product };
      products.push(stored);
      return { ...stored };
    },
    replace: (id, product) => {
      const index = products.findIndex((p) => p.id === id);
      products[index] = { ...product };
      return { ...product };
    },
    remove: (id) => {
      products = products.filter((p) => p.id !== id);
    },
    allocateId: () => {
      const id = nextId;
      nextId += 1;
      return id;
    },
  };
}

function createFileDataSource(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  // Phải khai báo trước rồi mới đọc: lần đầu read() gọi write() (tạo file), mà write() lại gán biến này
  // -> nếu viết `let data = read()` thì write() chạm vào biến chưa khởi tạo (ReferenceError: TDZ).
  let data;
  data = read();

  function read() {
    if (!fs.existsSync(filePath)) {
      const initial = { nextId: SEED_NEXT_ID, products: SEED_PRODUCTS.map((p) => ({ ...p })) };
      write(initial);
      return initial;
    }
    const raw = fs.readFileSync(filePath, 'utf8').trim();
    if (raw === '') return { nextId: SEED_NEXT_ID, products: [] };

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error(`File dữ liệu hỏng, không parse được JSON: ${filePath}`);
    }
    return {
      nextId: Number.isSafeInteger(parsed.nextId) && parsed.nextId > 0 ? parsed.nextId : 1,
      products: Array.isArray(parsed.products) ? parsed.products : [],
    };
  }

  // Ghi qua file tạm rồi rename: không bao giờ để lại file JSON bị cắt giữa chừng.
  function write(next) {
    const temp = `${filePath}.tmp`;
    fs.writeFileSync(temp, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
    fs.renameSync(temp, filePath);
    data = next;
  }

  return {
    name: 'file',
    all: () => data.products.map((p) => ({ ...p })),
    findById: (id) => {
      const found = data.products.find((p) => p.id === id);
      return found ? { ...found } : null;
    },
    insert: (product) => {
      const stored = { ...product };
      write({ ...data, products: [...data.products, stored] });
      return { ...stored };
    },
    replace: (id, product) => {
      const products = data.products.map((p) => (p.id === id ? { ...product } : p));
      write({ ...data, products });
      return { ...product };
    },
    remove: (id) => {
      write({ ...data, products: data.products.filter((p) => p.id !== id) });
    },
    // Ghi nextId ngay khi cấp: restart server vẫn không cấp lại id đã dùng.
    allocateId: () => {
      const id = data.nextId;
      write({ ...data, nextId: id + 1 });
      return id;
    },
  };
}

function createDataSource(config) {
  return config.dataSource === 'file' ? createFileDataSource(config.dataFile) : createMemoryDataSource();
}

module.exports = { createDataSource, createMemoryDataSource, createFileDataSource };
