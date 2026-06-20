// =============================================
// routes/absences.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/absences.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/',       ctrl.getAll);
router.get('/:id',    ctrl.getOne);
router.post('/',      requireRole('admin','directeur','enseignant'), ctrl.create);
router.put('/:id',    requireRole('admin','directeur','enseignant'), ctrl.update);
router.delete('/:id', requireRole('admin','directeur'), ctrl.remove);

module.exports = router;