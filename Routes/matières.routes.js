// routes/matieres.routes.js
const express = require('express');
const router  = express.Router();
const { getAll, getOne, create, update, remove } = require('../controllers/matieres.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/',      getAll);
router.get('/:id',   getOne);
router.post('/',     requireRole('admin','directeur'), create);
router.put('/:id',   requireRole('admin','directeur'), update);
router.delete('/:id',requireRole('admin'), remove);

module.exports = router;