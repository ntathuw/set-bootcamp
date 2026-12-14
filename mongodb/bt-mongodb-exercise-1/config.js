// config.js — chỗ duy nhất để đổi cấu hình. Đọc .env nếu có (không cần dotenv).
'use strict';

const fs = require('node:fs');
const path = require('node:path');

function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;

  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;

    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;

    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) process.env[key] = value; // env thật luôn thắng .env
  }
}

loadEnv();

module.exports = {
  port: Number(process.env.PORT) || 3000,

  // MongoDB: lấy từ .env, không hard-code trong code
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
  mongoDb: process.env.MONGODB_DB || 'set_products',

  // Rỗng = tắt requireToken (giữ contract y hệt bài n-layer)
  apiToken: process.env.API_TOKEN || '',

  maxBodyBytes: 1024 * 1024,
};
