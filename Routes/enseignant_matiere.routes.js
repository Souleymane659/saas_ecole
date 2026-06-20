// =============================================
// routes/enseignant_matiere.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/enseignant_matiere.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/',      ctrl.getAll);
router.get('/:id',   ctrl.getOne);
router.post('/',     requireRole('admin','directeur'), ctrl.create);
router.delete('/:id', requireRole('admin','directeur'), ctrl.remove);

module.exports = router;
