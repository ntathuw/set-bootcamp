// config.js — chỗ duy nhất để đổi cấu hình.
'use strict';

const path = require('node:path');

module.exports = {
  port: Number(process.env.PORT) || 3000,

  // ĐỔI ĐÚNG 1 DÒNG NÀY (hoặc set env DATA_SOURCE=file) là đổi nguồn dữ liệu.
  // Không tầng nào phía trên phải sửa: controller, repository, router, middleware giữ nguyên.
  dataSource: process.env.DATA_SOURCE === 'file' ? 'file' : 'memory',

  // Chỉ dùng khi dataSource = 'file'. File JSON chứa cả products và nextId.
  dataFile: process.env.DATA_FILE || path.join(__dirname, 'data', 'products.json'),

  // Rỗng = TẮT requireToken, để contract giống hệt bài 1 (bài 1 không có token).
  // Set API_TOKEN=demo-token là bật: mọi POST/PUT/PATCH/DELETE phải có header Authorization: Bearer <token>.
  apiToken: process.env.API_TOKEN || '',

  maxBodyBytes: 1024 * 1024,
};
