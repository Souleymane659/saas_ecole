// =============================================
// controllers/notifications.controller.js
// =============================================

const db = require('../config/db');

// ---- GET /api/notifications ----
const getAll = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE utilisateur_id = ? ORDER BY created_at DESC LIMIT 50',
      [userId]
    );
    res.json({ notifications: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/notifications/non-lues ----
const getUnread = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE utilisateur_id = ? AND lu = 0 ORDER BY created_at DESC',
      [userId]
    );
    res.json({ notifications: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- POST /api/notifications ----
const create = async (req, res) => {
  const { utilisateur_id, titre, message, type } = req.body;

  if (!utilisateur_id || !titre || !message) {
    return res.status(400).json({ message: 'Utilisateur, titre et message sont requis' });
  }

  const typesValides = ['info', 'success', 'warning', 'danger'];
  if (type && !typesValides.includes(type)) {
    return res.status(400).json({ message: 'Type invalide' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO notifications (utilisateur_id, titre, message, type) VALUES (?, ?, ?, ?)',
      [utilisateur_id, titre, message, type || 'info']
    );
    res.status(201).json({ message: 'Notification créée', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/notifications/:id/lu ----
const markAsRead = async (req, res) => {
  try {
    await db.query(
      'UPDATE notifications SET lu = 1 WHERE id = ? AND utilisateur_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Notification marquée comme lue' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- PUT /api/notifications/lire-tout ----
const markAllAsRead = async (req, res) => {
  try {
    await db.query(
      'UPDATE notifications SET lu = 1 WHERE utilisateur_id = ?',
      [req.user.id]
    );
    res.json({ message: 'Toutes les notifications marquées comme lues' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/notifications/:id ----
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM notifications WHERE id = ? AND utilisateur_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Notification supprimée' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { getAll, getUnread, create, markAsRead, markAllAsRead, remove };
