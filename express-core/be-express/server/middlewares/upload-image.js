const fs = require('fs');
const path = require('path');
const multer = require('multer');

// File ảnh nằm trong server/uploads/ và được mở công khai qua /uploads/<tên file> (express.static).
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const MAX_SIZE = 1024 * 1024; // 1MB
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    // Tên do server đặt, không dùng tên gốc: tránh trùng và tránh đường dẫn lạ trong originalname.
    const extension = path.extname(file.originalname).toLowerCase();
    const random = Math.random().toString(36).slice(2, 8);
    cb(null, `product-${req.params.id}-${Date.now()}-${random}${extension}`);
  },
});

const uploader = multer({
  storage,
  limits: { fileSize: MAX_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(extension)) {
      const error = new Error('Chỉ nhận ảnh png, jpg, gif, webp');
      error.status = 400;
      cb(error);
      return;
    }
    cb(null, true);
  },
});

// Bọc multer để lỗi (quá dung lượng, sai định dạng) thành 400 JSON thay vì rơi vào errorHandler.
function uploadProductImage(req, res, next) {
  uploader.single('image')(req, res, (err) => {
    if (!err) {
      next();
      return;
    }
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ message: 'Ảnh tối đa 1MB' });
      return;
    }
    res.status(err.status || 400).json({ message: err.message });
  });
}

module.exports = { uploadProductImage, uploader, UPLOAD_DIR, MAX_SIZE, ALLOWED_TYPES };
