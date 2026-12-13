// server.js — TẦNG 1: tạo http.createServer và nghe port.
// Nó cũng là nơi lắp ráp (composition root): tạo data-source -> repository -> controller -> router -> pipeline.
// Mỗi tầng chỉ nhận tầng dưới qua tham số, không tầng nào require chéo tầng khác.
'use strict';

const http = require('node:http');

const config = require('./config');
const { createDataSource } = require('./data-source');
const { createRepository } = require('./repository');
const { createController } = require('./controller');
const { createRouter } = require('./router');
const { createPipeline, runPipeline } = require('./middleware');

const dataSource = createDataSource(config);
const repository = createRepository({ dataSource });
const controller = createController({ repository });
const router = createRouter(controller);
const { stages, errorHandler } = createPipeline({ config, router });

const server = http.createServer((req, res) => {
  runPipeline(stages, errorHandler, req, res);
});

server.listen(config.port, () => {
  const where = dataSource.name === 'file' ? `file (${config.dataFile})` : 'memory';
  console.log(`Server N-layer đang chạy ở http://localhost:${config.port}`);
  console.log(`Nguồn dữ liệu: ${where}`);
  console.log(`Token cho method ghi: ${config.apiToken ? 'BẬT' : 'tắt (giống bài 1)'}`);
});
