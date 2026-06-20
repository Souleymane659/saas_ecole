// =============================================
// controllers/annees_scolaires.controller.js
// =============================================

const db = require('../config/db');

// ---- GET /api/annees-scolaires ----
const getAll = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM annees_scolaires ORDER BY date_debut DESC');
    res.json({ annees_scolaires: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/annees-scolaires/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM annees_scolaires WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Année scolaire introuvable' });
    res.json({ annee_scolaire: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/annees-scolaires/active ----
const getActive = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM annees_scolaires WHERE active = 1 LIMIT 1');
    if (!rows.length) return res.status(404).json({ message: 'Aucune année scolaire active' });
    res.json({ annee_scolaire: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/annees-scolaires ----
const create = async (req, res) => {
  const { libelle, date_debut, date_fin, active } = req.body;

  if (!libelle || !date_debut || !date_fin) {
    return res.status(400).json({ message: 'Libellé, date de début et date de fin sont requis' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO annees_scolaires (libelle, date_debut, date_fin, active) VALUES (?, ?, ?, ?)',
      [libelle, date_debut, date_fin, active || 0]
    );
    res.status(201).json({ message: 'Année scolaire créée', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ce libellé existe déjà' });
    }
    res.status(500).json({ message: err.message });
  }
};

// ---- PUT /api/annees-scolaires/:id ----
const update = async (req, res) => {
  const { id } = req.params;
  const { libelle, date_debut, date_fin, active } = req.body;

  try {
    await db.query(
      `UPDATE annees_scolaires SET
        libelle = COALESCE(?, libelle),
        date_debut = COALESCE(?, date_debut),
        date_fin = COALESCE(?, date_fin),
        active = COALESCE(?, active)
       WHERE id = ?`,
      [libelle || null, date_debut || null, date_fin || null, active || null, id]
    );
    res.json({ message: 'Année scolaire mise à jour' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Ce libellé existe déjà' });
    }
    res.status(500).json({ message: err.message });
  }
};

// ---- PUT /api/annees-scolaires/:id/activate ----
const activate = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('UPDATE annees_scolaires SET active = 0');
    await conn.query('UPDATE annees_scolaires SET active = 1 WHERE id = ?', [req.params.id]);
    await conn.commit();
    res.json({ message: 'Année scolaire activée' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
};

// ---- DELETE /api/annees-scolaires/:id ----
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM annees_scolaires WHERE id = ?', [req.params.id]);
    res.json({ message: 'Année scolaire supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, getActive, create, update, activate, remove };
