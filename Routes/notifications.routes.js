// =============================================
// routes/notifications.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/notifications.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/',          ctrl.getAll);
router.get('/non-lues',  ctrl.getUnread);
router.post('/',         ctrl.create);
router.put('/:id/lu',    ctrl.markAsRead);
router.put('/lire-tout', ctrl.markAllAsRead);
router.delete('/:id',    ctrl.remove);

module.exports = router;