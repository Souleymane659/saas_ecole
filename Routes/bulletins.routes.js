// =============================================
// routes/bulletins.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/bulletins.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/',           ctrl.getAll);
router.get('/:id',        ctrl.getOne);
router.post('/',          requireRole('admin','directeur','enseignant'), ctrl.create);
router.put('/:id',        requireRole('admin','directeur','enseignant'), ctrl.update);
router.put('/:id/valider', requireRole('admin','directeur'), ctrl.valider);
router.delete('/:id',     requireRole('admin'), ctrl.remove);

module.exports = router;
