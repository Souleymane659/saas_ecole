// =============================================
// routes/messages.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/messages.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/',           ctrl.getAll);
router.get('/:id',        ctrl.getOne);
router.post('/',          ctrl.create);
router.put('/:id/lu',     ctrl.markAsRead);
router.delete('/:id',     ctrl.remove);

module.exports = router;