const express = require('express');
const productController = require('../controllers/product-controller');
const productRepository = require('../repositories/product-repository');
const requireToken = require('../middlewares/require-token');
const { uploadProductImage } = require('../middlewares/upload-image');

const router = express.Router();

// Kiểm tra product có thật TRƯỚC khi multer ghi file: 404 thì không để lại file rác trong uploads/.
async function requireProduct(req, res, next) {
  const product = await productRepository.findById(req.params.id);
  if (!product) {
    res.status(404).json({ message: 'Không có product này' });
    return;
  }
  req.product = product;
  next();
}

router.get('/', productController.list);
router.get('/count', productController.count);
router.get('/:id', productController.getById);
router.post('/', requireToken, productController.create);
router.patch('/:id', requireToken, productController.update);
router.patch('/:id/stock', requireToken, productController.changeStock);
router.post('/:id/image', requireToken, requireProduct, uploadProductImage, productController.uploadImage);
router.delete('/:id', requireToken, productController.remove);

module.exports = router;
