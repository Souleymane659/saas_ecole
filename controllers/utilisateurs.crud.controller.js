// =============================================
// controllers/utilisateurs.crud.controller.js
// =============================================

const bcrypt = require('bcryptjs');
const db     = require('../config/db');

const getAll = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, nom, prenom, email, role, telephone, actif, created_at FROM utilisateurs ORDER BY prenom, nom');
    res.json({ utilisateurs: rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getOne = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, nom, prenom, email, role, telephone, actif, created_at FROM utilisateurs WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Utilisateur introuvable' });
    res.json({ utilisateur: rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const create = async (req, res) => {
  const { nom, prenom, email, mot_de_passe, role, telephone } = req.body;

  if (!nom || !prenom || !email || !mot_de_passe || !role) {
    return res.status(400).json({ message: 'Nom, prénom, email, mot de passe et rôle sont requis' });
  }

  try {
    const hashed = await bcrypt.hash(mot_de_passe, 10);
    const [result] = await db.query(
      'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role, telephone) VALUES (?,?,?,?,?,?)',
      [nom.trim(), prenom.trim(), email.trim().toLowerCase(), hashed, role, telephone || null]
    );
    res.status(201).json({ message: 'Utilisateur créé', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email déjà utilisé' });
    }
    res.status(500).json({ message: err.message });
  }
};

const update = async (req, res) => {
  const { nom, prenom, email, telephone, role, actif } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM utilisateurs WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Utilisateur introuvable' });

    await db.query(
      'UPDATE utilisateurs SET nom = COALESCE(?,nom), prenom = COALESCE(?,prenom), email = COALESCE(?,email), telephone = COALESCE(?,telephone), role = COALESCE(?,role), actif = COALESCE(?,actif) WHERE id = ?',
      [nom || null, prenom || null, email || null, telephone || null, role || null, actif || null, req.params.id]
    );
    res.json({ message: 'Utilisateur mis à jour' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const remove = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id FROM utilisateurs WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Utilisateur introuvable' });
    await db.query('DELETE FROM utilisateurs WHERE id = ?', [req.params.id]);
    res.json({ message: 'Utilisateur supprimé' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getAll, getOne, create, update, remove };
