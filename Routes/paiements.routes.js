// routes/paiements.routes.js
const express = require('express');
const router  = express.Router();
const { paiements } = require('../controllers/paiements.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/',      paiements.getAll);
router.post('/',     requireRole('admin','directeur'), paiements.create);
router.put('/:id',   requireRole('admin','directeur'), paiements.update);
router.delete('/:id',requireRole('admin'), paiements.remove);

module.exports = router;