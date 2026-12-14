// data-source.js — TẦNG 6: nơi DUY NHẤT chạm MongoDB. Bản Ex2: thêm filter, sort, phân trang,
// soft delete và index. Bên trên không biết gì về Mongo, chỉ thấy interface async.
'use strict';

const { MongoClient } = require('mongodb');
const { HttpError } = require('./http-util');

const PRODUCTS = 'products';
const COUNTERS = 'counters';

// _id và cờ soft-delete là chuyện nội bộ, không trả ra API.
const PUBLIC_VIEW = { projection: { _id: 0, deleted: 0, deletedAt: 0 } };
// Bản dùng nội bộ (restore cần biết deleted), vẫn ẩn _id.
const INTERNAL_VIEW = { projection: { _id: 0 } };

// Soft delete: mọi truy vấn đọc đều loại document đã xoá. Doc mới luôn có deleted: false.
const NOT_DELETED = { deleted: { $ne: true } };

let client = null;
let db = null;

async function connect(config) {
  if (db) return db;

  client = new MongoClient(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  db = client.db(config.mongoDb);

  const products = db.collection(PRODUCTS);
  await products.createIndex({ id: 1 }, { unique: true });
  // Tên là duy nhất, nhưng chỉ trong các product CHƯA xoá -> xoá rồi được dùng lại tên.
  await products.createIndex(
    { name: 1 },
    { unique: true, name: 'name_unique_alive', partialFilterExpression: { deleted: false } },
  );
  // Index cho filter + sort (chứng minh bằng explain, xem README).
  await products.createIndex({ price: 1 });
  await products.createIndex({ stock: 1 });
  await products.createIndex({ category: 1 });
  await products.createIndex({ deleted: 1, id: 1 });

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

// Đọc: luôn gộp NOT_DELETED với filter của tầng trên.
function alive(filter = {}) {
  return { $and: [NOT_DELETED, filter] };
}

async function find(filter = {}, { sort = { id: 1 }, skip = 0, limit = 0 } = {}) {
  let cursor = products().find(alive(filter), PUBLIC_VIEW).sort(sort);
  if (skip > 0) cursor = cursor.skip(skip);
  if (limit > 0) cursor = cursor.limit(limit);
  return cursor.toArray();
}

async function count(filter = {}) {
  return products().countDocuments(alive(filter));
}

async function findById(id, { includeDeleted = false } = {}) {
  return products().findOne(includeDeleted ? { id } : alive({ id }), includeDeleted ? INTERNAL_VIEW : PUBLIC_VIEW);
}

// Mongo chặn trùng index unique bằng lỗi E11000 — không được để lỗi thô đó ra API.
function translateDuplicate(err, message = 'name đã tồn tại') {
  if (err && err.code === 11000) return new HttpError(409, message);
  return err;
}

async function insert(product) {
  try {
    await products().insertOne({ deleted: false, ...product });
  } catch (err) {
    throw translateDuplicate(err);
  }
  return { ...product };
}

async function replace(id, product) {
  try {
    await products().replaceOne({ id }, { ...product, deleted: false });
  } catch (err) {
    throw translateDuplicate(err);
  }
  return { ...product };
}

// PATCH: chỉ $set các field được phép sửa, không đụng tới id / deleted / counters.
async function setFields(id, fields) {
  try {
    await products().updateOne({ id, ...NOT_DELETED }, { $set: fields });
  } catch (err) {
    throw translateDuplicate(err);
  }
}

// Trừ/cộng tồn bằng $inc (atomic). Với change âm, đưa luôn điều kiện stock >= -change vào filter
// để 2 request đồng thời không thể cùng lọt qua bước kiểm tra.
async function adjustStock(id, change) {
  const filter = { id, ...NOT_DELETED };
  if (change < 0) filter.stock = { $gte: -change };
  return products().updateOne(filter, { $inc: { stock: change } });
}

async function softDelete(id) {
  return products().updateOne({ id, ...NOT_DELETED }, { $set: { deleted: true, deletedAt: new Date() } });
}

async function restore(id) {
  try {
    return await products().updateOne({ id, deleted: true }, { $set: { deleted: false }, $unset: { deletedAt: '' } });
  } catch (err) {
    // Tên cũ đã bị một product khác dùng trong lúc sản phẩm này đang bị xoá mềm.
    throw translateDuplicate(err, 'name đã được product khác dùng, không thể khôi phục');
  }
}

async function allocateId() {
  const result = await counters().findOneAndUpdate(
    { _id: PRODUCTS },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  const seq = result && typeof result.seq === 'number' ? result.seq : result && result.value && result.value.seq;
  if (typeof seq !== 'number') throw new Error('Không đọc được counters.seq sau khi $inc');
  return seq;
}

// explain("executionStats") để chứng minh truy vấn đi bằng IXSCAN chứ không quét cả collection.
async function explain(filter = {}, { sort = { id: 1 } } = {}) {
  return products().find(alive(filter)).sort(sort).explain('executionStats');
}

function createMongoDataSource() {
  return { name: 'mongodb', find, count, findById, insert, replace, setFields, adjustStock, softDelete, restore, allocateId, explain };
}

module.exports = { connect, getDb, close, createMongoDataSource, NOT_DELETED };
