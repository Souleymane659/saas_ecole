// =============================================
// routes/annees_scolaires.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/annees_scolaires.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

//router.use(verifyToken);
router.get('/',           ctrl.getAll);
router.get('/active',     ctrl.getActive);
router.get('/:id',        ctrl.getOne);
router.post('/',          requireRole('admin','directeur'), ctrl.create);
router.put('/:id',        requireRole('admin','directeur'), ctrl.update);
router.put('/:id/activate', requireRole('admin','directeur'), ctrl.activate);
router.delete('/:id',     requireRole('admin'), ctrl.remove);

module.exports = router;
