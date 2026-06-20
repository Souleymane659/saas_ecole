// =============================================
// routes/utilisateurs.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/utilisateurs.crud.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/',     ctrl.getAll);
router.get('/:id',  ctrl.getOne);
router.post('/',    requireRole('admin'), ctrl.create);
router.put('/:id',  ctrl.update);
router.delete('/:id', requireRole('admin'), ctrl.remove);

module.exports = router;


// =============================================
// routes/eleves.routes.js (exporté séparément)
// =============================================