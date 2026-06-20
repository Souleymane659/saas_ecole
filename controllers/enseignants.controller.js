// =============================================
// controllers/enseignants.controller.js
// =============================================

const bcrypt = require('bcryptjs');
const db     = require('../config/db');

const SELECT_ENS = `
  SELECT en.id, en.matricule, en.specialite, en.date_embauche, en.salaire,
         u.id AS utilisateur_id, u.nom, u.prenom, u.email, u.telephone, u.actif
  FROM enseignants en
  JOIN utilisateurs u ON en.utilisateur_id = u.id
`;

const getAll = async (req, res) => {
  try {
    const { search } = req.query;
    let sql = SELECT_ENS + ' WHERE 1=1';
    const params = [];
    if (search) {
      sql += ' AND (u.nom LIKE ? OR u.prenom LIKE ? OR en.matricule LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    sql += ' ORDER BY u.prenom, u.nom';
    const [rows] = await db.query(sql, params);
    res.json({ enseignants: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_ENS + ' WHERE en.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Enseignant introuvable' });
    res.json({ enseignant: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const genMatriculeEns = async () => {
  const year = new Date().getFullYear();
  const [rows] = await db.query('SELECT COUNT(*) AS cnt FROM enseignants');
  return `ENS-${year}-${String(rows[0].cnt + 1).padStart(3, '0')}`;
};

const create = async (req, res) => {
  const { nom, prenom, email, mot_de_passe, specialite, date_embauche, salaire, telephone } = req.body;
  if (!nom || !prenom || !email) {
    return res.status(400).json({ message: 'Nom, prénom et email sont requis' });
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(mot_de_passe || 'Prof@2024', 10);
    const [uRes] = await conn.query(
      'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role, telephone) VALUES (?,?,?,?,?,?)',
      [nom.trim(), prenom.trim(), email.trim().toLowerCase(), hash, 'enseignant', telephone||null]
    );
    const matricule = await genMatriculeEns();
    const [eRes] = await conn.query(
      'INSERT INTO enseignants (utilisateur_id, matricule, specialite, date_embauche, salaire) VALUES (?,?,?,?,?)',
      [uRes.insertId, matricule, specialite||null, date_embauche||null, salaire||null]
    );
    await conn.commit();
    res.status(201).json({ message: 'Enseignant ajouté', id: eRes.insertId, matricule });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email déjà utilisé' });
    res.status(500).json({ message: err.message });
  } finally { conn.release(); }
};

const update = async (req, res) => {
  const { id } = req.params;
  const { nom, prenom, email, telephone, specialite, date_embauche, salaire } = req.body;
  try {
    const [rows] = await db.query('SELECT utilisateur_id FROM enseignants WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Introuvable' });
    await db.query(
      'UPDATE utilisateurs SET nom=COALESCE(?,nom), prenom=COALESCE(?,prenom), email=COALESCE(?,email), telephone=COALESCE(?,telephone) WHERE id=?',
      [nom||null, prenom||null, email||null, telephone||null, rows[0].utilisateur_id]
    );
    await db.query(
      'UPDATE enseignants SET specialite=COALESCE(?,specialite), date_embauche=COALESCE(?,date_embauche), salaire=COALESCE(?,salaire) WHERE id=?',
      [specialite||null, date_embauche||null, salaire||null, id]
    );
    res.json({ message: 'Enseignant mis à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const remove = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const [rows] = await conn.query('SELECT utilisateur_id FROM enseignants WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Introuvable' });
    await conn.beginTransaction();
    await conn.query('DELETE FROM enseignants WHERE id = ?', [req.params.id]);
    await conn.query('DELETE FROM utilisateurs WHERE id = ?', [rows[0].utilisateur_id]);
    await conn.commit();
    res.json({ message: 'Enseignant supprimé' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally { conn.release(); }
};

module.exports = { getAll, getOne, create, update, remove };


// =============================================
// controllers/classes.controller.js
// =============================================
// NOTE: Export séparé — voir classes.controller.js