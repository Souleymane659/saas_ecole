// controllers/niveaux.controller.js
const db = require('../config/db');

// GET tous les niveaux
const getAll = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM niveaux ORDER BY ordre');
    res.json({ niveaux: rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET un niveau par ID
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM niveaux WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Niveau introuvable' });
    res.json({ niveau: rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST créer un niveau
const create = async (req, res) => {
  const { nom, ordre } = req.body;
  if (!nom) return res.status(400).json({ message: 'Nom requis' });

  try {
    await db.query('INSERT INTO niveaux (nom, ordre) VALUES (?, ?)', [nom.trim(), ordre || 0]);
    res.json({ message: 'Niveau créé avec succès' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT mettre à jour un niveau
const update = async (req, res) => {
  const { nom, ordre } = req.body;
  if (!nom) return res.status(400).json({ message: 'Nom requis' });

  try {
    const [result] = await db.query('UPDATE niveaux SET nom = ?, ordre = ? WHERE id = ?', [nom.trim(), ordre || 0, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Niveau introuvable' });
    res.json({ message: 'Niveau mis à jour avec succès' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE supprimer un niveau
const remove = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM niveaux WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Niveau introuvable' });
    res.json({ message: 'Niveau supprimé avec succès' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getAll, getOne, create, update, remove };
