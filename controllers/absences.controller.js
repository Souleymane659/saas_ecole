// =============================================
// controllers/absences.controller.js
// =============================================

const db = require('../config/db');

const SELECT_ABSENCE = `
  SELECT a.*, e.matricule, u.nom AS eleve_nom, u.prenom AS eleve_prenom,
         c.nom AS classe_nom, en.nom AS enseignant_nom, en.prenom AS enseignant_prenom
  FROM absences a
  JOIN eleves e ON a.eleve_id = e.id
  JOIN utilisateurs u ON e.utilisateur_id = u.id
  LEFT JOIN classes c ON e.classe_id = c.id
  LEFT JOIN enseignants ens ON a.enseignant_id = ens.id
  LEFT JOIN utilisateurs en ON ens.utilisateur_id = en.id
`;

// ---- GET /api/absences ----
const getAll = async (req, res) => {
  try {
    const { eleve_id, date_debut, date_fin, justifiee } = req.query;
    let sql = SELECT_ABSENCE + ' WHERE 1=1';
    const params = [];

    if (eleve_id) { sql += ' AND a.eleve_id = ?'; params.push(eleve_id); }
    if (date_debut) { sql += ' AND a.date_absence >= ?'; params.push(date_debut); }
    if (date_fin) { sql += ' AND a.date_absence <= ?'; params.push(date_fin); }
    if (justifiee !== undefined) { sql += ' AND a.justifiee = ?'; params.push(justifiee); }

    sql += ' ORDER BY a.date_absence DESC, a.heure_debut';
    const [rows] = await db.query(sql, params);
    res.json({ absences: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/absences/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_ABSENCE + ' WHERE a.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Absence introuvable' });
    res.json({ absence: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/absences ----
const create = async (req, res) => {
  const { eleve_id, date_absence, heure_debut, heure_fin, motif, justifiee, justificatif, enseignant_id } = req.body;

  if (!eleve_id || !date_absence) {
    return res.status(400).json({ message: 'Élève et date d\'absence sont requis' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO absences (eleve_id, date_absence, heure_debut, heure_fin, motif, justifiee, justificatif, enseignant_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [eleve_id, date_absence, heure_debut || null, heure_fin || null, motif || null, justifiee || 0, justificatif || null, enseignant_id || null]
    );
    res.status(201).json({ message: 'Absence enregistrée', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/absences/:id ----
const update = async (req, res) => {
  const { id } = req.params;
  const { date_absence, heure_debut, heure_fin, motif, justifiee, justificatif, enseignant_id } = req.body;

  try {
    await db.query(
      `UPDATE absences SET
        date_absence = COALESCE(?, date_absence),
        heure_debut = COALESCE(?, heure_debut),
        heure_fin = COALESCE(?, heure_fin),
        motif = COALESCE(?, motif),
        justifiee = COALESCE(?, justifiee),
        justificatif = COALESCE(?, justificatif),
        enseignant_id = COALESCE(?, enseignant_id)
       WHERE id = ?`,
      [date_absence || null, heure_debut || null, heure_fin || null, motif || null, justifiee || null, justificatif || null, enseignant_id || null, id]
    );
    res.json({ message: 'Absence mise à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/absences/:id ----
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM absences WHERE id = ?', [req.params.id]);
    res.json({ message: 'Absence supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, update, remove };
