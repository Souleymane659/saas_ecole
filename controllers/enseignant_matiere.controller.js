// =============================================
// controllers/enseignant_matiere.controller.js
// =============================================

const db = require('../config/db');

const SELECT_ENSEIGNANT_MATIERE = `
  SELECT em.*, c.nom AS classe_nom, m.nom AS matiere_nom, m.code AS matiere_code,
         u.nom AS enseignant_nom, u.prenom AS enseignant_prenom
  FROM enseignant_matiere em
  JOIN classes c ON em.classe_id = c.id
  JOIN matieres m ON em.matiere_id = m.id
  JOIN enseignants e ON em.enseignant_id = e.id
  JOIN utilisateurs u ON e.utilisateur_id = u.id
`;

// ---- GET /api/enseignant-matiere ----
const getAll = async (req, res) => {
  try {
    const { enseignant_id, matiere_id, classe_id, annee_scolaire_id } = req.query;
    let sql = SELECT_ENSEIGNANT_MATIERE + ' WHERE 1=1';
    const params = [];

    if (enseignant_id) { sql += ' AND em.enseignant_id = ?'; params.push(enseignant_id); }
    if (matiere_id) { sql += ' AND em.matiere_id = ?'; params.push(matiere_id); }
    if (classe_id) { sql += ' AND em.classe_id = ?'; params.push(classe_id); }
    if (annee_scolaire_id) { sql += ' AND em.annee_scolaire_id = ?'; params.push(annee_scolaire_id); }

    sql += ' ORDER BY c.nom, m.nom';
    const [rows] = await db.query(sql, params);
    res.json({ enseignant_matiere: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/enseignant-matiere/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_ENSEIGNANT_MATIERE + ' WHERE em.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Affectation introuvable' });
    res.json({ enseignant_matiere: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/enseignant-matiere ----
const create = async (req, res) => {
  const { enseignant_id, matiere_id, classe_id, annee_scolaire_id } = req.body;

  if (!enseignant_id || !matiere_id || !classe_id || !annee_scolaire_id) {
    return res.status(400).json({ message: 'Enseignant, matière, classe et année scolaire sont requis' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO enseignant_matiere (enseignant_id, matiere_id, classe_id, annee_scolaire_id)
       VALUES (?, ?, ?, ?)`,
      [enseignant_id, matiere_id, classe_id, annee_scolaire_id]
    );
    res.status(201).json({ message: 'Affectation créée', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/enseignant-matiere/:id ----
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM enseignant_matiere WHERE id = ?', [req.params.id]);
    res.json({ message: 'Affectation supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, remove };
