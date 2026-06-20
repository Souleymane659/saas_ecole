// =============================================
// controllers/utilisateurs.controller.js
// =============================================

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../config/db');

// ---- POST /api/auth/login ----
const login = async (req, res) => {
  const { email, mot_de_passe } = req.body;

  if (!email || !mot_de_passe) {
    return res.status(400).json({ message: 'Email et mot de passe requis' });
  }

  try {
    const [rows] = await db.query(
      'SELECT * FROM utilisateurs WHERE email = ? AND actif = 1',
      [email.trim().toLowerCase()]
    );

    if (!rows.length) {
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
    if (!match) {
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    const { mot_de_passe: _, ...userSafe } = user;
    res.json({ token, user: userSafe });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ---- GET /api/auth/me ----
const me = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, nom, prenom, email, role, telephone, photo, created_at FROM utilisateurs WHERE id = ?',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Utilisateur introuvable' });
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ---- PUT /api/auth/password ----
const changePassword = async (req, res) => {
  const { ancien_mdp, nouveau_mdp } = req.body;

  if (!ancien_mdp || !nouveau_mdp) {
    return res.status(400).json({ message: 'Les deux mots de passe sont requis' });
  }
  if (nouveau_mdp.length < 6) {
    return res.status(400).json({ message: 'Le mot de passe doit faire au moins 6 caractères' });
  }

  try {
    const [rows] = await db.query('SELECT mot_de_passe FROM utilisateurs WHERE id = ?', [req.user.id]);
    const match = await bcrypt.compare(ancien_mdp, rows[0].mot_de_passe);
    if (!match) return res.status(400).json({ message: 'Ancien mot de passe incorrect' });

    const hash = await bcrypt.hash(nouveau_mdp, 10);
    await db.query('UPDATE utilisateurs SET mot_de_passe = ? WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'Mot de passe modifié avec succès' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { login, me, changePassword };