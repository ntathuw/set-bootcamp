// server.js — TẦNG 1: tạo http.createServer, kết nối MongoDB TRƯỚC rồi mới listen.
// Nếu listen trước: request đầu tiên rơi vào lúc database chưa sẵn sàng -> 500.
'use strict';

const http = require('node:http');

const config = require('./config');
const { connect, close, createMongoDataSource } = require('./data-source');
const { createRepository } = require('./repository');
const { createController } = require('./controller');
const { createRouter } = require('./router');
const { createPipeline, runPipeline } = require('./middleware');

const dataSource = createMongoDataSource();
const repository = createRepository({ dataSource });
const controller = createController({ repository });
const router = createRouter(controller);
const { stages, errorHandler } = createPipeline({ config, router });

const server = http.createServer((req, res) => {
  runPipeline(stages, errorHandler, req, res);
});

async function start() {
  await connect(config); // <-- phải xong trước khi listen

  server.listen(config.port, () => {
    console.log(`Server đang chạy ở http://localhost:${config.port}`);
    console.log(`MongoDB: ${config.mongoUri} — database ${config.mongoDb}, collection products`);
  });
}

async function shutdown(signal) {
  console.log(`\n${signal}: đóng server và kết nối MongoDB...`);
  server.close();
  await close();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch((err) => {
  console.error(`Không kết nối được MongoDB (${config.mongoUri}): ${err.message}`);
  console.error('Kiểm tra: đã chạy "npm run db" chưa / MONGODB_URI trong .env có đúng không.');
  process.exit(1);
});
