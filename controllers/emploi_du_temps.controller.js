// =============================================
// controllers/emploi_du_temps.controller.js
// =============================================

const db = require('../config/db');

const SELECT_EMPLOI = `
  SELECT e.*, c.nom AS classe_nom, m.nom AS matiere_nom, m.code AS matiere_code,
         u.nom AS enseignant_nom, u.prenom AS enseignant_prenom
  FROM emploi_du_temps e
  JOIN classes c ON e.classe_id = c.id
  JOIN matieres m ON e.matiere_id = m.id
  JOIN enseignant_matiere em ON e.matiere_id = em.matiere_id AND e.classe_id = em.classe_id
  JOIN enseignants ens ON em.enseignant_id = ens.id
  JOIN utilisateurs u ON ens.utilisateur_id = u.id
`;

// ---- GET /api/emploidutemps ----
const getAll = async (req, res) => {
  try {
    const { classe_id, matiere_id, enseignant_id, jour, annee_scolaire_id } = req.query;
    let sql = SELECT_EMPLOI + ' WHERE 1=1';
    const params = [];

    if (classe_id) { sql += ' AND e.classe_id = ?'; params.push(classe_id); }
    if (matiere_id) { sql += ' AND e.matiere_id = ?'; params.push(matiere_id); }
    if (enseignant_id) { sql += ' AND e.enseignant_id = ?'; params.push(enseignant_id); }
    if (jour) { sql += ' AND e.jour = ?'; params.push(jour); }
    if (annee_scolaire_id) { sql += ' AND e.annee_scolaire_id = ?'; params.push(annee_scolaire_id); }

    sql += ' ORDER BY FIELD(e.jour, "Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"), e.heure_debut';
    const [rows] = await db.query(sql, params);
    res.json({ emploi_du_temps: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/emploidutemps/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_EMPLOI + ' WHERE e.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Créneau introuvable' });
    res.json({ creneau: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/emploidutemps ----
const create = async (req, res) => {
  const { classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle, annee_scolaire_id } = req.body;

  if (!classe_id || !matiere_id || !enseignant_id || !jour || !heure_debut || !heure_fin || !annee_scolaire_id) {
    return res.status(400).json({ message: 'Classe, matière, enseignant, jour, heures et année scolaire sont requis' });
  }

  const joursValides = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  if (!joursValides.includes(jour)) {
    return res.status(400).json({ message: 'Jour invalide' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO emploi_du_temps (classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle, annee_scolaire_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle || null, annee_scolaire_id]
    );
    res.status(201).json({ message: 'Créneau ajouté', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/emploidutemps/:id ----
const update = async (req, res) => {
  const { id } = req.params;
  const { classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle, annee_scolaire_id } = req.body;

  try {
    await db.query(
      `UPDATE emploi_du_temps SET
        classe_id = COALESCE(?, classe_id),
        matiere_id = COALESCE(?, matiere_id),
        enseignant_id = COALESCE(?, enseignant_id),
        jour = COALESCE(?, jour),
        heure_debut = COALESCE(?, heure_debut),
        heure_fin = COALESCE(?, heure_fin),
        salle = COALESCE(?, salle),
        annee_scolaire_id = COALESCE(?, annee_scolaire_id)
       WHERE id = ?`,
      [classe_id || null, matiere_id || null, enseignant_id || null, jour || null, heure_debut || null, heure_fin || null, salle || null, annee_scolaire_id || null, id]
    );
    res.json({ message: 'Créneau mis à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/emploidutemps/:id ----
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM emploi_du_temps WHERE id = ?', [req.params.id]);
    res.json({ message: 'Créneau supprimé' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, update, remove };
