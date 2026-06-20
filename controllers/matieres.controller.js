// =============================================
// controllers/matieres.controller.js
// =============================================

const db = require('../config/db');

const getAll = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM matieres ORDER BY nom');
    res.json({ matieres: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getOne = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM matieres WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Matière introuvable' });
    res.json({ matiere: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const create = async (req, res) => {
  const { nom, code, coefficient, description } = req.body;
  if (!nom || !code) return res.status(400).json({ message: 'Nom et code requis' });
  try {
    const [result] = await db.query(
      'INSERT INTO matieres (nom, code, coefficient, description) VALUES (?,?,?,?)',
      [nom.trim(), code.trim().toUpperCase(), coefficient || 1.00, description || null]
    );
    res.status(201).json({ message: 'Matière créée', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Code déjà utilisé' });
    res.status(500).json({ message: err.message });
  }
};

const update = async (req, res) => {
  const { nom, code, coefficient, description } = req.body;
  try {
    await db.query(
      'UPDATE matieres SET nom=COALESCE(?,nom), code=COALESCE(?,code), coefficient=COALESCE(?,coefficient), description=COALESCE(?,description) WHERE id=?',
      [nom||null, code||null, coefficient||null, description||null, req.params.id]
    );
    res.json({ message: 'Matière mise à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM matieres WHERE id = ?', [req.params.id]);
    res.json({ message: 'Matière supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, update, remove };


// =============================================
// controllers/notes.controller.js
// =============================================

const getNotesAll = async (req, res) => {
  try {
    const { classe_id, eleve_id, periode_id, matiere_id } = req.query;
    let sql = `
      SELECT n.id, n.note, n.note_sur, n.type_evaluation, n.date_evaluation, n.commentaire,
             n.eleve_id, n.matiere_id, n.periode_id, n.enseignant_id,
             ue.prenom AS eleve_prenom, ue.nom AS eleve_nom,
             m.nom AS matiere_nom, p.nom AS periode_nom,
             uen.prenom AS ens_prenom, uen.nom AS ens_nom
      FROM notes n
      JOIN eleves e ON n.eleve_id = e.id
      JOIN utilisateurs ue ON e.utilisateur_id = ue.id
      JOIN matieres m ON n.matiere_id = m.id
      JOIN periodes p ON n.periode_id = p.id
      JOIN enseignants en ON n.enseignant_id = en.id
      JOIN utilisateurs uen ON en.utilisateur_id = uen.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'eleve') {
      sql += ' AND e.utilisateur_id = ?'; params.push(req.user.id);
    } else if (req.user.role === 'enseignant') {
      sql += ' AND en.utilisateur_id = ?'; params.push(req.user.id);
    }
    if (classe_id) { sql += ' AND e.classe_id = ?'; params.push(classe_id); }
    if (eleve_id)  { sql += ' AND n.eleve_id = ?';  params.push(eleve_id); }
    if (periode_id){ sql += ' AND n.periode_id = ?'; params.push(periode_id); }
    if (matiere_id){ sql += ' AND n.matiere_id = ?'; params.push(matiere_id); }
    sql += ' ORDER BY n.date_evaluation DESC';

    const [rows] = await db.query(sql, params);
    res.json({ notes: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getNoteOne = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT n.*, ue.prenom AS eleve_prenom, ue.nom AS eleve_nom,
              m.nom AS matiere_nom, p.nom AS periode_nom
       FROM notes n
       JOIN eleves e ON n.eleve_id = e.id JOIN utilisateurs ue ON e.utilisateur_id = ue.id
       JOIN matieres m ON n.matiere_id = m.id JOIN periodes p ON n.periode_id = p.id
       WHERE n.id = ?`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Note introuvable' });
    res.json({ note: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const createNote = async (req, res) => {
  const { eleve_id, matiere_id, periode_id, note, type_evaluation, date_evaluation, commentaire } = req.body;
  if (!eleve_id || !matiere_id || !periode_id || note === undefined || !date_evaluation) {
    return res.status(400).json({ message: 'Champs obligatoires manquants' });
  }
  if (parseFloat(note) < 0 || parseFloat(note) > 20) {
    return res.status(400).json({ message: 'La note doit être entre 0 et 20' });
  }
  try {
    // Récupérer l'ID enseignant lié à l'utilisateur connecté
    const [ens] = await db.query('SELECT id FROM enseignants WHERE utilisateur_id = ?', [req.user.id]);
    const enseignant_id = ens[0]?.id || 1; // fallback pour admin

    const [result] = await db.query(
      'INSERT INTO notes (eleve_id, matiere_id, enseignant_id, periode_id, type_evaluation, note, date_evaluation, commentaire) VALUES (?,?,?,?,?,?,?,?)',
      [eleve_id, matiere_id, enseignant_id, periode_id, type_evaluation||'devoir', note, date_evaluation, commentaire||null]
    );
    res.status(201).json({ message: 'Note ajoutée', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const updateNote = async (req, res) => {
  const { note, type_evaluation, date_evaluation, commentaire } = req.body;
  try {
    if (note !== undefined && (parseFloat(note) < 0 || parseFloat(note) > 20)) {
      return res.status(400).json({ message: 'La note doit être entre 0 et 20' });
    }
    await db.query(
      'UPDATE notes SET note=COALESCE(?,note), type_evaluation=COALESCE(?,type_evaluation), date_evaluation=COALESCE(?,date_evaluation), commentaire=COALESCE(?,commentaire) WHERE id=?',
      [note||null, type_evaluation||null, date_evaluation||null, commentaire||null, req.params.id]
    );
    res.json({ message: 'Note mise à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const removeNote = async (req, res) => {
  try {
    await db.query('DELETE FROM notes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Note supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports.notes = { getAll: getNotesAll, getOne: getNoteOne, create: createNote, update: updateNote, remove: removeNote };


// =============================================
// controllers/absences.controller.js
// =============================================

const getAbsAll = async (req, res) => {
  try {
    const { eleve_id, classe_id, justifiee } = req.query;
    let sql = `
      SELECT a.id, a.date_absence, a.heure_debut, a.heure_fin, a.motif, a.justifiee, a.justificatif,
             a.eleve_id, ue.prenom AS eleve_prenom, ue.nom AS eleve_nom,
             c.nom AS classe_nom
      FROM absences a
      JOIN eleves e ON a.eleve_id = e.id
      JOIN utilisateurs ue ON e.utilisateur_id = ue.id
      LEFT JOIN classes c ON e.classe_id = c.id
      WHERE 1=1
    `;
    const params = [];
    if (req.user.role === 'eleve') { sql += ' AND e.utilisateur_id = ?'; params.push(req.user.id); }
    if (eleve_id)  { sql += ' AND a.eleve_id = ?';    params.push(eleve_id); }
    if (classe_id) { sql += ' AND e.classe_id = ?';   params.push(classe_id); }
    if (justifiee !== undefined) { sql += ' AND a.justifiee = ?'; params.push(justifiee); }
    sql += ' ORDER BY a.date_absence DESC';
    const [rows] = await db.query(sql, params);
    res.json({ absences: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const createAbs = async (req, res) => {
  const { eleve_id, date_absence, heure_debut, heure_fin, motif, justifiee } = req.body;
  if (!eleve_id || !date_absence) return res.status(400).json({ message: 'Élève et date requis' });
  try {
    const [ens] = await db.query('SELECT id FROM enseignants WHERE utilisateur_id = ?', [req.user.id]);
    const [result] = await db.query(
      'INSERT INTO absences (eleve_id, date_absence, heure_debut, heure_fin, motif, justifiee, enseignant_id) VALUES (?,?,?,?,?,?,?)',
      [eleve_id, date_absence, heure_debut||null, heure_fin||null, motif||null, justifiee||0, ens[0]?.id||null]
    );
    res.status(201).json({ message: 'Absence enregistrée', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const updateAbs = async (req, res) => {
  const { justifiee, motif, justificatif } = req.body;
  try {
    await db.query(
      'UPDATE absences SET justifiee=COALESCE(?,justifiee), motif=COALESCE(?,motif), justificatif=COALESCE(?,justificatif) WHERE id=?',
      [justifiee!=null?justifiee:null, motif||null, justificatif||null, req.params.id]
    );
    res.json({ message: 'Absence mise à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const removeAbs = async (req, res) => {
  try {
    await db.query('DELETE FROM absences WHERE id = ?', [req.params.id]);
    res.json({ message: 'Absence supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports.absences = { getAll: getAbsAll, create: createAbs, update: updateAbs, remove: removeAbs };


// =============================================
// controllers/emploidutemps.controller.js
// =============================================

const getEdtAll = async (req, res) => {
  try {
    const { classe_id, enseignant_id } = req.query;
    let sql = `
      SELECT edt.id, edt.jour, edt.heure_debut, edt.heure_fin, edt.salle,
             c.nom AS classe_nom, edt.classe_id,
             m.nom AS matiere_nom, edt.matiere_id,
             ue.prenom AS enseignant_prenom, ue.nom AS enseignant_nom, edt.enseignant_id
      FROM emploi_du_temps edt
      JOIN classes c ON edt.classe_id = c.id
      JOIN matieres m ON edt.matiere_id = m.id
      JOIN enseignants en ON edt.enseignant_id = en.id
      JOIN utilisateurs ue ON en.utilisateur_id = ue.id
      WHERE 1=1
    `;
    const params = [];
    if (classe_id)     { sql += ' AND edt.classe_id = ?';    params.push(classe_id); }
    if (enseignant_id) { sql += ' AND edt.enseignant_id = ?'; params.push(enseignant_id); }
    sql += ' ORDER BY FIELD(edt.jour,"Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"), edt.heure_debut';
    const [rows] = await db.query(sql, params);
    res.json({ emploi: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const createEdt = async (req, res) => {
  const { classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle, annee_scolaire_id } = req.body;
  if (!classe_id || !matiere_id || !enseignant_id || !jour || !heure_debut || !heure_fin) {
    return res.status(400).json({ message: 'Tous les champs sont requis' });
  }
  try {
    const [conflict] = await db.query(
      `SELECT id FROM emploi_du_temps WHERE classe_id=? AND jour=? AND (
         (heure_debut < ? AND heure_fin > ?) OR (heure_debut >= ? AND heure_debut < ?)
       )`,
      [classe_id, jour, heure_fin, heure_debut, heure_debut, heure_fin]
    );
    if (conflict.length) return res.status(409).json({ message: 'Conflit d\'horaire pour cette classe' });

    const annee = annee_scolaire_id || 1;
    const [result] = await db.query(
      'INSERT INTO emploi_du_temps (classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle, annee_scolaire_id) VALUES (?,?,?,?,?,?,?,?)',
      [classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle||null, annee]
    );
    res.status(201).json({ message: 'Créneau ajouté', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const updateEdt = async (req, res) => {
  const { jour, heure_debut, heure_fin, salle } = req.body;
  try {
    await db.query(
      'UPDATE emploi_du_temps SET jour=COALESCE(?,jour), heure_debut=COALESCE(?,heure_debut), heure_fin=COALESCE(?,heure_fin), salle=COALESCE(?,salle) WHERE id=?',
      [jour||null, heure_debut||null, heure_fin||null, salle||null, req.params.id]
    );
    res.json({ message: 'Créneau mis à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const removeEdt = async (req, res) => {
  try {
    await db.query('DELETE FROM emploi_du_temps WHERE id = ?', [req.params.id]);
    res.json({ message: 'Créneau supprimé' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports.emploi = { getAll: getEdtAll, create: createEdt, update: updateEdt, remove: removeEdt };