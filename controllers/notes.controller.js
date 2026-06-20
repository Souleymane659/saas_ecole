// =============================================
// controllers/notes.controller.js
// =============================================

const db = require('../config/db');

const SELECT_NOTE = `
  SELECT n.*, e.matricule, u.nom AS eleve_nom, u.prenom AS eleve_prenom,
         m.nom AS matiere_nom, m.code AS matiere_coefficient,
         en.nom AS enseignant_nom, en.prenom AS enseignant_prenom,
         p.nom AS periode_nom, c.nom AS classe_nom
  FROM notes n
  JOIN eleves e ON n.eleve_id = e.id
  JOIN utilisateurs u ON e.utilisateur_id = u.id
  JOIN matieres m ON n.matiere_id = m.id
  JOIN enseignants ens ON n.enseignant_id = ens.id
  JOIN utilisateurs en ON ens.utilisateur_id = en.id
  LEFT JOIN periodes p ON n.periode_id = p.id
  LEFT JOIN classes c ON e.classe_id = c.id
`;

// ---- GET /api/notes ----
const getAll = async (req, res) => {
  try {
    const { eleve_id, matiere_id, enseignant_id, periode_id, classe_id } = req.query;
    let sql = SELECT_NOTE + ' WHERE 1=1';
    const params = [];

    if (eleve_id) { sql += ' AND n.eleve_id = ?'; params.push(eleve_id); }
    if (matiere_id) { sql += ' AND n.matiere_id = ?'; params.push(matiere_id); }
    if (enseignant_id) { sql += ' AND n.enseignant_id = ?'; params.push(enseignant_id); }
    if (periode_id) { sql += ' AND n.periode_id = ?'; params.push(periode_id); }
    if (classe_id) { sql += ' AND e.classe_id = ?'; params.push(classe_id); }

    sql += ' ORDER BY n.date_evaluation DESC';
    const [rows] = await db.query(sql, params);
    res.json({ notes: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/notes/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_NOTE + ' WHERE n.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Note introuvable' });
    res.json({ note: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/notes ----
const create = async (req, res) => {
  const { eleve_id, matiere_id, enseignant_id, periode_id, type_evaluation, note, note_sur, commentaire, date_evaluation } = req.body;

  if (!eleve_id || !matiere_id || !enseignant_id || !note || !date_evaluation) {
    return res.status(400).json({ message: 'Élève, matière, enseignant, note et date sont requis' });
  }

  const typesValides = ['devoir', 'examen', 'controle', 'participation'];
  if (type_evaluation && !typesValides.includes(type_evaluation)) {
    return res.status(400).json({ message: 'Type d\'évaluation invalide' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO notes (eleve_id, matiere_id, enseignant_id, periode_id, type_evaluation, note, note_sur, commentaire, date_evaluation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [eleve_id, matiere_id, enseignant_id, periode_id || null, type_evaluation || 'devoir', note, note_sur || 20, commentaire || null, date_evaluation]
    );
    res.status(201).json({ message: 'Note enregistrée', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/notes/:id ----
const update = async (req, res) => {
  const { id } = req.params;
  const { type_evaluation, note, note_sur, commentaire, date_evaluation } = req.body;

  try {
    await db.query(
      `UPDATE notes SET
        type_evaluation = COALESCE(?, type_evaluation),
        note = COALESCE(?, note),
        note_sur = COALESCE(?, note_sur),
        commentaire = COALESCE(?, commentaire),
        date_evaluation = COALESCE(?, date_evaluation)
       WHERE id = ?`,
      [type_evaluation || null, note || null, note_sur || null, commentaire || null, date_evaluation || null, id]
    );
    res.json({ message: 'Note mise à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/notes/:id ----
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM notes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Note supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, update, remove };
