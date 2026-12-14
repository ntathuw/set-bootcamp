// data-source.js — TẦNG 6: nơi DUY NHẤT chạm MongoDB. Ba collection: products, customers, orders.
// Order lưu customerId + items nhúng (snapshot name/price lúc mua) — không join lại giá hiện tại.
'use strict';

const { MongoClient } = require('mongodb');
const { HttpError } = require('./http-util');

const PRODUCTS = 'products';
const CUSTOMERS = 'customers';
const ORDERS = 'orders';
const COUNTERS = 'counters';

const NO_ID = { projection: { _id: 0 } };

let client = null;
let db = null;

async function connect(config) {
  if (db) return db;

  client = new MongoClient(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  db = client.db(config.mongoDb);

  // Unique index cho MÃ: products.code và orders.code (mã đơn), customers.code.
  await db.collection(PRODUCTS).createIndex({ code: 1 }, { unique: true });
  await db.collection(CUSTOMERS).createIndex({ code: 1 }, { unique: true });
  await db.collection(ORDERS).createIndex({ code: 1 }, { unique: true });
  await db.collection(ORDERS).createIndex({ customerId: 1 });
  await db.collection(ORDERS).createIndex({ createdAt: -1 });

  return db;
}

function getDb() {
  if (!db) throw new Error('Database chưa sẵn sàng: phải await connect() trước');
  return db;
}

async function close() {
  if (!client) return;
  await client.close();
  client = null;
  db = null;
}

const col = (name) => getDb().collection(name);

function translateDuplicate(err, message) {
  if (err && err.code === 11000) return new HttpError(409, message);
  return err;
}

// ---------- counters: id số cho customer ----------
async function allocateId(name) {
  const result = await col(COUNTERS).findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  const seq = result && typeof result.seq === 'number' ? result.seq : result && result.value && result.value.seq;
  if (typeof seq !== 'number') throw new Error(`Không đọc được counters.${name}.seq`);
  return seq;
}

// ---------- products ----------
async function listProducts() {
  return col(PRODUCTS).find({}, NO_ID).sort({ code: 1 }).toArray();
}

async function findProductByCode(code) {
  return col(PRODUCTS).findOne({ code }, NO_ID);
}

async function findProductsByCodes(codes) {
  if (codes.length === 0) return [];
  return col(PRODUCTS).find({ code: { $in: codes } }, NO_ID).toArray();
}

async function insertProduct(product) {
  try {
    await col(PRODUCTS).insertOne({ ...product });
  } catch (err) {
    throw translateDuplicate(err, 'code của product đã tồn tại');
  }
  return { ...product };
}

// ---------- customers ----------
async function listCustomers() {
  return col(CUSTOMERS).find({}, NO_ID).sort({ id: 1 }).toArray();
}

async function findCustomerById(id) {
  return col(CUSTOMERS).findOne({ id }, NO_ID);
}

async function insertCustomer(customer) {
  try {
    await col(CUSTOMERS).insertOne({ ...customer });
  } catch (err) {
    throw translateDuplicate(err, 'code của customer đã tồn tại');
  }
  return { ...customer };
}

// ---------- orders ----------
// items đã là snapshot: { productCode, name, price, quantity } — giá chốt tại thời điểm mua.
async function insertOrder(order) {
  try {
    await col(ORDERS).insertOne({ ...order });
  } catch (err) {
    throw translateDuplicate(err, 'mã đơn đã tồn tại');
  }
  return { ...order };
}

async function findOrders({ skip = 0, limit = 10 }) {
  return col(ORDERS).find({}, NO_ID).sort({ createdAt: -1, code: 1 }).skip(skip).limit(limit).toArray();
}

async function countOrders() {
  return col(ORDERS).countDocuments();
}

// $lookup: lấy thông tin khách hiện tại (mới nhất) cho một đơn.
async function findOrderWithCustomer(code) {
  const rows = await col(ORDERS)
    .aggregate([
      { $match: { code } },
      {
        $lookup: {
          from: CUSTOMERS,
          localField: 'customerId',
          foreignField: 'id',
          as: 'customer',
        },
      },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          code: 1,
          customerId: 1,
          createdAt: 1,
          items: 1,
          totalAmount: 1,
          customer: { id: '$customer.id', code: '$customer.code', name: '$customer.name', phone: '$customer.phone' },
        },
      },
    ])
    .toArray();
  return rows[0] || null;
}

// Aggregate ①: báo cáo từng đơn — tổng tiền tính lại từ items + số product (dòng hàng).
async function reportPerOrder() {
  return col(ORDERS)
    .aggregate([
      {
        $project: {
          _id: 0,
          code: 1,
          customerId: 1,
          createdAt: 1,
          productCount: { $size: '$items' },
          totalQuantity: { $sum: '$items.quantity' },
          totalAmount: {
            $sum: { $map: { input: '$items', as: 'item', in: { $multiply: ['$$item.price', '$$item.quantity'] } } },
          },
        },
      },
      { $sort: { code: 1 } },
    ])
    .toArray();
}

// Aggregate ②: phân loại theo tổng tiền bằng $bucket.
// Biên trên của nhóm giữa là 100001 vì tiền VND là số nguyên: [50000, 100001) = 50.000..100.000,
// nhờ vậy đơn đúng 100.000đ rơi vào nhóm GIỮA như đề yêu cầu (mặc định $bucket là [lower, upper)).
async function reportBuckets() {
  const rows = await col(ORDERS)
    .aggregate([
      {
        $addFields: {
          totalAmount: { $sum: { $map: { input: '$items', as: 'item', in: { $multiply: ['$$item.price', '$$item.quantity'] } } } },
        },
      },
      {
        $bucket: {
          groupBy: '$totalAmount',
          boundaries: [0, 50000, 100001],
          default: 'tren-100k',
          output: { count: { $sum: 1 }, revenue: { $sum: '$totalAmount' }, orders: { $push: '$code' } },
        },
      },
    ])
    .toArray();

  const LABEL = { 0: 'duoi-50k', 50000: '50k-100k' };
  const order = ['duoi-50k', '50k-100k', 'tren-100k'];
  const normalized = rows.map((row) => ({
    bucket: typeof row._id === 'number' ? LABEL[row._id] : row._id,
    count: row.count,
    revenue: row.revenue,
    orders: row.orders.sort(),
  }));

  return normalized.sort((a, b) => order.indexOf(a.bucket) - order.indexOf(b.bucket));
}

// Index: giải thích truy vấn $lookup theo mã đơn (phải IXSCAN orders.code_1)
async function explainOrderByCode(code) {
  return col(ORDERS).find({ code }).explain('executionStats');
}

function createMongoDataSource() {
  return {
    name: 'mongodb',
    allocateId,
    listProducts,
    findProductByCode,
    findProductsByCodes,
    insertProduct,
    listCustomers,
    findCustomerById,
    insertCustomer,
    insertOrder,
    findOrders,
    countOrders,
    findOrderWithCustomer,
    reportPerOrder,
    reportBuckets,
    explainOrderByCode,
  };
}

module.exports = { connect, getDb, close, createMongoDataSource };
