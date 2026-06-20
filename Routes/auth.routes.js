// =============================================
// routes/auth.routes.js
// =============================================
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/auth.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.post('/login',    ctrl.login);
router.get('/me',        verifyToken, ctrl.me);
router.put('/password',  verifyToken, ctrl.changePassword);

module.exports = router;