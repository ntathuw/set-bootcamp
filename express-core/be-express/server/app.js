const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const { notFound, errorHandler } = require('./middlewares/error-handler');
const productRoutes = require('./routes/product-routes');
const orderRoutes = require('./routes/order-routes');
const reportRoutes = require('./routes/report-routes');
const { CORS_ORIGIN } = require('./config');
const { UPLOAD_DIR } = require('./middlewares/upload-image');

const app = express();

app.use(morgan('dev'));
app.use(cors({ origin: [CORS_ORIGIN] }));
app.use(express.json());

app.use('/products', productRoutes);
app.use('/orders', orderRoutes);
app.use('/reports', reportRoutes);
app.use('/uploads', express.static(UPLOAD_DIR));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
