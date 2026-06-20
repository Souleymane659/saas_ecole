// =============================================
// middlewares/auth.middleware.js
// =============================================

const jwt = require('jsonwebtoken');
const db  = require('../config/db');

// ---- Vérification du token JWT ----
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token manquant ou invalide' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Recharger l'utilisateur depuis la BDD pour vérifier qu'il est toujours actif
    const [rows] = await db.query(
      'SELECT id, nom, prenom, email, role, actif FROM utilisateurs WHERE id = ?',
      [decoded.id]
    );
    if (!rows.length || !rows[0].actif) {
      return res.status(401).json({ message: 'Utilisateur inactif ou introuvable' });
    }
    req.user = rows[0];
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expirée, veuillez vous reconnecter' });
    }
    return res.status(401).json({ message: 'Token invalide' });
  }
};

// ---- Restriction par rôle(s) ----
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Non authentifié' });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Accès refusé. Rôle requis : ${roles.join(' ou ')}`,
    });
  }
  next();
};

module.exports = { verifyToken, requireRole };