// =============================================
// controllers/messages.controller.js
// =============================================

const db = require('../config/db');

const SELECT_MESSAGE = `
  SELECT m.*, 
         u_exp.nom AS expediteur_nom, u_exp.prenom AS expediteur_prenom, u_exp.role AS expediteur_role,
         u_dest.nom AS destinataire_nom, u_dest.prenom AS destinataire_prenom, u_dest.role AS destinataire_role
  FROM messages m
  JOIN utilisateurs u_exp ON m.expediteur_id = u_exp.id
  JOIN utilisateurs u_dest ON m.destinataire_id = u_dest.id
`;

// ---- GET /api/messages ----
const getAll = async (req, res) => {
  try {
    const userId = req.user.id;
    const { boite } = req.query; // 'recus' ou 'envoyes'

    let sql = SELECT_MESSAGE + ' WHERE 1=1';
    const params = [];

    if (boite === 'envoyes') {
      sql += ' AND m.expediteur_id = ?';
      params.push(userId);
    } else {
      sql += ' AND m.destinataire_id = ?';
      params.push(userId);
    }

    sql += ' ORDER BY m.created_at DESC';
    const [rows] = await db.query(sql, params);
    res.json({ messages: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/messages/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_MESSAGE + ' WHERE m.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Message introuvable' });
    res.json({ message: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/messages ----
const create = async (req, res) => {
  const { destinataire_id, sujet, contenu } = req.body;

  if (!destinataire_id || !sujet || !contenu) {
    return res.status(400).json({ message: 'Destinataire, sujet et contenu sont requis' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO messages (expediteur_id, destinataire_id, sujet, contenu) VALUES (?, ?, ?, ?)',
      [req.user.id, destinataire_id, sujet, contenu]
    );
    res.status(201).json({ message: 'Message envoyé', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/messages/:id/lu ----
const markAsRead = async (req, res) => {
  try {
    await db.query(
      'UPDATE messages SET lu = 1, date_lu = CURRENT_TIMESTAMP WHERE id = ? AND destinataire_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Message marqué comme lu' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/messages/:id ----
const remove = async (req, res) => {
  try {
    const userId = req.user.id;
    await db.query('DELETE FROM messages WHERE id = ? AND (expediteur_id = ? OR destinataire_id = ?)', 
      [req.params.id, userId, userId]);
    res.json({ message: 'Message supprimé' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getOne, create, markAsRead, remove };
