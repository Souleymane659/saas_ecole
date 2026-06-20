// =============================================
// controllers/periodes.controller.js
// =============================================

const db = require('../config/db');

const SELECT_PERIODE = `
  SELECT p.*, a.libelle AS annee_scolaire_libelle
  FROM periodes p
  LEFT JOIN annees_scolaires a ON p.annee_scolaire_id = a.id
`;

// ---- GET /api/periodes ----
const getAll = async (req, res) => {
  try {
    const { annee_scolaire_id } = req.query;
    let sql = SELECT_PERIODE + ' WHERE 1=1';
    const params = [];

    if (annee_scolaire_id) { sql += ' AND p.annee_scolaire_id = ?'; params.push(annee_scolaire_id); }

    sql += ' ORDER BY p.annee_scolaire_id, p.numero';
    const [rows] = await db.query(sql, params);
    res.json({ periodes: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/periodes/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_PERIODE + ' WHERE p.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Période introuvable' });
    res.json({ periode: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/periodes ----
const create = async (req, res) => {
  const { nom, type, numero, annee_scolaire_id, date_debut, date_fin } = req.body;

  if (!nom || !numero || !annee_scolaire_id) {
    return res.status(400).json({ message: 'Nom, numéro et année scolaire sont requis' });
  }

  const typesValides = ['trimestre', 'semestre'];
  if (type && !typesValides.includes(type)) {
    return res.status(400).json({ message: 'Type invalide (trimestre ou semestre)' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO periodes (nom, type, numero, annee_scolaire_id, date_debut, date_fin)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nom, type || 'trimestre', numero, annee_scolaire_id, date_debut || null, date_fin || null]
    );
    res.status(201).json({ message: 'Période créée', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/periodes/:id ----
const update = async (req, res) => {
  const { id } = req.params;
  const { nom, type, numero, annee_scolaire_id, date_debut, date_fin } = req.body;

  try {
    await db.query(
      `UPDATE periodes SET
        nom = COALESCE(?, nom),
        type = COALESCE(?, type),
        numero = COALESCE(?, numero),
        annee_scolaire_id = COALESCE(?, annee_scolaire_id),
        date_debut = COALESCE(?, date_debut),
        date_fin = COALESCE(?, date_fin)
       WHERE id = ?`,
      [nom || null, type || null, numero || null, annee_scolaire_id || null, date_debut || null, date_fin || null, id]
    );
    res.json({ message: 'Période mise à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/periodes/:id ----
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM periodes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Période supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, update, remove };
