// routes/dashboard.routes.js
const express = require('express');
const router  = express.Router();
const { dashboard } = require('../controllers/paiements.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.get('/', dashboard.getDashboard);

module.exports = router;


// ---- Fichiers créés séparément pour niveaux, periodes, notifications ----