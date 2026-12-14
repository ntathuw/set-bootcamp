// db.js — bật một MongoDB thật trên máy để dev và chấm bài. Chạy: npm run db
// Dữ liệu nằm trong data-db/, tắt bật vẫn còn. Chỉ là công cụ dev, KHÔNG phải data-source của app.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const PORT = Number(process.env.DB_PORT) || 27017;
const dbPath = path.join(__dirname, 'data-db');

async function main() {
  fs.mkdirSync(dbPath, { recursive: true });
  console.log('Đang bật MongoDB (lần đầu phải tải mongod về, các lần sau bật ngay)...');
  const mongod = await MongoMemoryServer.create({
    instance: { port: PORT, ip: '127.0.0.1', portGeneration: false, dbPath, storageEngine: 'wiredTiger' },
  });
  console.log(`MongoDB đang chạy: mongodb://127.0.0.1:${PORT}`);
  console.log(`Dữ liệu lưu ở ${dbPath}. Ctrl+C để tắt.`);

  const stop = async () => {
    await mongod.stop({ doCleanup: false });
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error('Không bật được MongoDB:', err.message);
  if (/port/i.test(err.message)) console.error(`Port ${PORT} đang bị chương trình khác dùng (một MongoDB khác?). Tắt nó rồi chạy lại.`);
  process.exit(1);
});
