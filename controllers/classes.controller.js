// =============================================
// controllers/classes.controller.js
// =============================================

const db = require('../config/db');

const getAll = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.id, c.nom, c.capacite, c.annee_scolaire_id,
             n.nom AS niveau_nom, n.id AS niveau_id,
             a.libelle AS annee_libelle,
             COUNT(e.id) AS nb_eleves
      FROM classes c
      LEFT JOIN niveaux n ON c.niveau_id = n.id
      LEFT JOIN annees_scolaires a ON c.annee_scolaire_id = a.id
      LEFT JOIN eleves e ON e.classe_id = c.id AND e.statut = 'actif'
      GROUP BY c.id
      ORDER BY n.ordre, c.nom
    `);
    res.json({ classes: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, n.nom AS niveau_nom, a.libelle AS annee_libelle
      FROM classes c
      LEFT JOIN niveaux n ON c.niveau_id = n.id
      LEFT JOIN annees_scolaires a ON c.annee_scolaire_id = a.id
      WHERE c.id = ?
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Classe introuvable' });
    res.json({ classe: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const create = async (req, res) => {
  const { nom, niveau_id, capacite, annee_scolaire_id } = req.body;
  if (!nom || !niveau_id || !annee_scolaire_id) {
    return res.status(400).json({ message: 'Nom, niveau et année scolaire requis' });
  }
  try {
    const [result] = await db.query(
      'INSERT INTO classes (nom, niveau_id, capacite, annee_scolaire_id) VALUES (?,?,?,?)',
      [nom.trim(), niveau_id, capacite || 40, annee_scolaire_id]
    );
    res.status(201).json({ message: 'Classe créée', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const update = async (req, res) => {
  const { nom, niveau_id, capacite, annee_scolaire_id } = req.body;
  try {
    const [rows] = await db.query('SELECT id FROM classes WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Classe introuvable' });
    await db.query(
      `UPDATE classes SET
        nom = COALESCE(?,nom),
        niveau_id = COALESCE(?,niveau_id),
        capacite = COALESCE(?,capacite),
        annee_scolaire_id = COALESCE(?,annee_scolaire_id)
       WHERE id = ?`,
      [nom||null, niveau_id||null, capacite||null, annee_scolaire_id||null, req.params.id]
    );
    res.json({ message: 'Classe mise à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const remove = async (req, res) => {
  try {
    const [eleves] = await db.query('SELECT id FROM eleves WHERE classe_id = ?', [req.params.id]);
    if (eleves.length) {
      return res.status(400).json({ message: `Impossible : ${eleves.length} élève(s) dans cette classe` });
    }
    await db.query('DELETE FROM classes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Classe supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, update, remove };