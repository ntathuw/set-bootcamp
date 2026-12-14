// data-source.js — TẦNG 6: nơi DUY NHẤT chạm dữ liệu. Bản này dữ liệu nằm trong MongoDB.
// Interface giữ nguyên như bản JSON: all / findById / insert / replace / remove / allocateId
// (chỉ khác là mọi hàm đều async) nên repository và các tầng trên gần như không phải sửa.
'use strict';

const { MongoClient } = require('mongodb');

const PRODUCTS = 'products';
const COUNTERS = 'counters';

// _id của Mongo là chuyện nội bộ: không bao giờ trả ra API, API vẫn dùng id số.
const NO_INTERNAL_ID = { projection: { _id: 0 } };

let client = null;
let db = null;

async function connect(config) {
  if (db) return db;

  client = new MongoClient(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  db = client.db(config.mongoDb);

  // id số là khoá thật của collection; unique index chặn 2 product cùng id.
  await db.collection(PRODUCTS).createIndex({ id: 1 }, { unique: true });
  return db;
}

function getDb() {
  if (!db) throw new Error('Database chưa sẵn sàng: phải await connect() trước khi dùng');
  return db;
}

async function close() {
  if (!client) return;
  await client.close();
  client = null;
  db = null;
}

const products = () => getDb().collection(PRODUCTS);
const counters = () => getDb().collection(COUNTERS);

async function all() {
  return products().find({}, NO_INTERNAL_ID).sort({ id: 1 }).toArray();
}

async function findById(id) {
  return products().findOne({ id }, NO_INTERNAL_ID);
}

async function insert(product) {
  await products().insertOne({ ...product });
  return { ...product };
}

async function replace(id, product) {
  await products().replaceOne({ id }, { ...product });
  return { ...product };
}

async function remove(id) {
  await products().deleteOne({ id });
}

// id số tăng dần, KHÔNG cấp lại sau khi xoá và không nhảy khi restart:
// counters giữ bộ đếm trong database, $inc là phép tăng atomic nên nhiều request cùng lúc vẫn không trùng.
async function allocateId() {
  const result = await counters().findOneAndUpdate(
    { _id: PRODUCTS },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  );

  // driver v6+ trả thẳng document; bản cũ trả { value }
  const seq = result && typeof result.seq === 'number' ? result.seq : result && result.value && result.value.seq;
  if (typeof seq !== 'number') throw new Error('Không đọc được counters.seq sau khi $inc');
  return seq;
}

function createMongoDataSource() {
  return { name: 'mongodb', all, findById, insert, replace, remove, allocateId };
}

module.exports = { connect, getDb, close, createMongoDataSource };
