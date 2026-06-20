// =============================================
// routes/eleves.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/eleves.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');
const multer = require('multer');
const path = require('path');

// Configuration du stockage des fichiers (photos élèves)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads', 'eleves');
    require('fs').mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'photo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Seuls les fichiers image (JPEG, JPG, PNG, GIF) sont autorisés'));
  }
});

router.use(verifyToken);
router.get('/',      ctrl.getAll);
router.get('/:id',   ctrl.getOne);
router.post('/',     requireRole('admin','directeur'), ctrl.create);
router.put('/:id',   requireRole('admin','directeur'), ctrl.update);
router.post('/:id/photo', requireRole('admin','directeur'), upload.single('photo'), ctrl.uploadPhoto);
router.delete('/:id/photo', requireRole('admin','directeur'), ctrl.deletePhoto);
router.delete('/:id',requireRole('admin'), ctrl.remove);

module.exports = router;