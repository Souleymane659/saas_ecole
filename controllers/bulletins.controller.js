// =============================================
// controllers/bulletins.controller.js
// =============================================

const db = require('../config/db');

const SELECT_BULLETIN = `
  SELECT b.*, e.matricule, u.nom AS eleve_nom, u.prenom AS eleve_prenom,
         c.nom AS classe_nom, p.nom AS periode_nom, u2.nom AS valide_par_nom
  FROM bulletins b
  JOIN eleves e ON b.eleve_id = e.id
  JOIN utilisateurs u ON e.utilisateur_id = u.id
  LEFT JOIN classes c ON e.classe_id = c.id
  LEFT JOIN periodes p ON b.periode_id = p.id
  LEFT JOIN utilisateurs u2 ON b.valide_par = u2.id
`;

// ---- GET /api/bulletins ----
const getAll = async (req, res) => {
  try {
    const { eleve_id, periode_id, classe_id } = req.query;
    let sql = SELECT_BULLETIN + ' WHERE 1=1';
    const params = [];

    if (eleve_id) { sql += ' AND b.eleve_id = ?'; params.push(eleve_id); }
    if (periode_id) { sql += ' AND b.periode_id = ?'; params.push(periode_id); }
    if (classe_id) { sql += ' AND e.classe_id = ?'; params.push(classe_id); }

    sql += ' ORDER BY p.numero, u.prenom, u.nom';
    const [rows] = await db.query(sql, params);
    res.json({ bulletins: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/bulletins/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_BULLETIN + ' WHERE b.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Bulletin introuvable' });
    res.json({ bulletin: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/bulletins ----
const create = async (req, res) => {
  const { eleve_id, periode_id, moyenne_generale, rang, appreciation, valide, valide_par } = req.body;

  if (!eleve_id || !periode_id) {
    return res.status(400).json({ message: 'Élève et période sont requis' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO bulletins (eleve_id, periode_id, moyenne_generale, rang, appreciation, valide, valide_par)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [eleve_id, periode_id, moyenne_generale || null, rang || null, appreciation || null, valide || 0, valide_par || null]
    );
    res.status(201).json({ message: 'Bulletin créé', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/bulletins/:id ----
const update = async (req, res) => {
  const { id } = req.params;
  const { moyenne_generale, rang, appreciation, valide, valide_par } = req.body;

  try {
    await db.query(
      `UPDATE bulletins SET
        moyenne_generale = COALESCE(?, moyenne_generale),
        rang = COALESCE(?, rang),
        appreciation = COALESCE(?, appreciation),
        valide = COALESCE(?, valide),
        valide_par = COALESCE(?, valide_par)
       WHERE id = ?`,
      [moyenne_generale || null, rang || null, appreciation || null, valide || null, valide_par || null, id]
    );
    res.json({ message: 'Bulletin mis à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/bulletins/:id/valider ----
const valider = async (req, res) => {
  try {
    await db.query(
      'UPDATE bulletins SET valide = 1, valide_par = ? WHERE id = ?',
      [req.user.id, req.params.id]
    );
    res.json({ message: 'Bulletin validé' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/bulletins/:id ----
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM bulletins WHERE id = ?', [req.params.id]);
    res.json({ message: 'Bulletin supprimé' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, update, valider, remove };
