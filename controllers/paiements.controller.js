// =============================================
// controllers/paiements.controller.js
// =============================================

const db = require('../config/db');

const getAll = async (req, res) => {
  try {
    const { eleve_id, type_paiement, statut, mois } = req.query;
    let sql = `
      SELECT p.id, p.montant, p.type_paiement, p.mode_paiement, p.reference,
             p.statut, p.date_paiement, p.notes, p.created_at,
             ue.prenom AS eleve_prenom, ue.nom AS eleve_nom,
             pr.nom AS periode_nom
      FROM paiements p
      JOIN eleves e ON p.eleve_id = e.id
      JOIN utilisateurs ue ON e.utilisateur_id = ue.id
      LEFT JOIN periodes pr ON p.periode_id = pr.id
      WHERE 1=1
    `;
    const params = [];
    if (req.user.role === 'eleve') { sql += ' AND e.utilisateur_id = ?'; params.push(req.user.id); }
    if (req.user.role === 'parent') {
      sql += ' AND e.parent_id = (SELECT id FROM utilisateurs WHERE id = ?)'; params.push(req.user.id);
    }
    if (eleve_id)      { sql += ' AND p.eleve_id = ?';       params.push(eleve_id); }
    if (type_paiement) { sql += ' AND p.type_paiement = ?';  params.push(type_paiement); }
    if (statut)        { sql += ' AND p.statut = ?';         params.push(statut); }
    if (mois)          { sql += ' AND DATE_FORMAT(p.date_paiement,"%Y-%m") = ?'; params.push(mois); }
    sql += ' ORDER BY p.date_paiement DESC';
    const [rows] = await db.query(sql, params);
    res.json({ paiements: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const create = async (req, res) => {
  const { eleve_id, montant, type_paiement, mode_paiement, date_paiement, periode_id, reference, notes } = req.body;
  if (!eleve_id || !montant || !type_paiement || !date_paiement) {
    return res.status(400).json({ message: 'Élève, montant, type et date requis' });
  }
  try {
    // Générer une référence unique si non fournie
    const ref = reference || `PAY-${Date.now()}`;
    const [result] = await db.query(
      `INSERT INTO paiements (eleve_id, montant, type_paiement, mode_paiement, date_paiement,
        periode_id, reference, notes, statut, created_by)
       VALUES (?,?,?,?,?,?,?,?,'paye',?)`,
      [eleve_id, montant, type_paiement, mode_paiement||'especes', date_paiement,
       periode_id||null, ref, notes||null, req.user.id]
    );
    res.status(201).json({ message: 'Paiement enregistré', id: result.insertId, reference: ref });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Référence déjà utilisée' });
    res.status(500).json({ message: err.message });
  }
};

const update = async (req, res) => {
  const { statut, notes } = req.body;
  try {
    await db.query(
      'UPDATE paiements SET statut=COALESCE(?,statut), notes=COALESCE(?,notes) WHERE id=?',
      [statut||null, notes||null, req.params.id]
    );
    res.json({ message: 'Paiement mis à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM paiements WHERE id = ?', [req.params.id]);
    res.json({ message: 'Paiement supprimé' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports.paiements = { getAll, create, update, remove };


// =============================================
// controllers/messages.controller.js
// =============================================

const getMsgAll = async (req, res) => {
  try {
    const { type } = req.query; // 'recus' ou 'envoyes'
    const userId = req.user.id;
    let sql = `
      SELECT m.id, m.sujet, m.contenu, m.lu, m.created_at,
             ue.prenom AS expediteur_prenom, ue.nom AS expediteur_nom,
             ud.prenom AS destinataire_prenom, ud.nom AS destinataire_nom
      FROM messages m
      JOIN utilisateurs ue ON m.expediteur_id = ue.id
      JOIN utilisateurs ud ON m.destinataire_id = ud.id
    `;
    if (type === 'envoyes') {
      sql += ' WHERE m.expediteur_id = ?';
    } else {
      sql += ' WHERE m.destinataire_id = ?'; // défaut : messages reçus
    }
    sql += ' ORDER BY m.created_at DESC';
    const [rows] = await db.query(sql, [userId]);
    res.json({ messages: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getMsgOne = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT m.*, ue.prenom AS expediteur_prenom, ue.nom AS expediteur_nom
       FROM messages m JOIN utilisateurs ue ON m.expediteur_id = ue.id
       WHERE m.id = ? AND (m.expediteur_id = ? OR m.destinataire_id = ?)`,
      [req.params.id, req.user.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Message introuvable' });
    res.json({ message: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const sendMsg = async (req, res) => {
  const { destinataire_id, sujet, contenu } = req.body;
  if (!destinataire_id || !sujet || !contenu) {
    return res.status(400).json({ message: 'Destinataire, sujet et contenu requis' });
  }
  try {
    const [dest] = await db.query('SELECT id FROM utilisateurs WHERE id = ?', [destinataire_id]);
    if (!dest.length) return res.status(404).json({ message: 'Destinataire introuvable' });

    const [result] = await db.query(
      'INSERT INTO messages (expediteur_id, destinataire_id, sujet, contenu) VALUES (?,?,?,?)',
      [req.user.id, destinataire_id, sujet.trim(), contenu.trim()]
    );
    // Créer une notification pour le destinataire
    await db.query(
      'INSERT INTO notifications (utilisateur_id, titre, message, type) VALUES (?,?,?,?)',
      [destinataire_id, 'Nouveau message', `Nouveau message de ${req.user.prenom} ${req.user.nom} : ${sujet}`, 'info']
    );
    res.status(201).json({ message: 'Message envoyé', id: result.insertId });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const markRead = async (req, res) => {
  try {
    await db.query(
      'UPDATE messages SET lu = 1, date_lu = NOW() WHERE id = ? AND destinataire_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Message marqué comme lu' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports.messages = { getAll: getMsgAll, getOne: getMsgOne, send: sendMsg, markRead };


// =============================================
// controllers/dashboard.controller.js
// =============================================

const getDashboard = async (req, res) => {
  try {
    const [[eleveRow]]   = await db.query("SELECT COUNT(*) AS total FROM eleves WHERE statut='actif'");
    const [[ensRow]]     = await db.query("SELECT COUNT(*) AS total FROM enseignants");
    const [[classeRow]]  = await db.query("SELECT COUNT(*) AS total FROM classes WHERE annee_scolaire_id = (SELECT id FROM annees_scolaires WHERE active=1 LIMIT 1)");
    const [[payRow]]     = await db.query("SELECT COALESCE(SUM(montant),0) AS total FROM paiements WHERE statut='paye' AND MONTH(date_paiement)=MONTH(NOW()) AND YEAR(date_paiement)=YEAR(NOW())");
    const [[absRow]]     = await db.query("SELECT COUNT(*) AS total FROM absences WHERE date_absence >= DATE_SUB(NOW(), INTERVAL 7 DAY)");

    const [repartition] = await db.query(`
      SELECT n.nom AS niveau, COUNT(e.id) AS total
      FROM eleves e
      JOIN classes c ON e.classe_id = c.id
      JOIN niveaux n ON c.niveau_id = n.id
      WHERE e.statut = 'actif'
      GROUP BY n.id
      ORDER BY n.ordre
    `);

    // Dernières activités (inscriptions + paiements)
    const [activites] = await db.query(`
      (SELECT CONCAT(u.prenom,' ',u.nom,' inscrit(e)') AS message, e.created_at AS date, '#534AB7' AS color
       FROM eleves e JOIN utilisateurs u ON e.utilisateur_id = u.id ORDER BY e.created_at DESC LIMIT 3)
      UNION ALL
      (SELECT CONCAT('Paiement de ',FORMAT(p.montant,0),' FCFA') AS message, p.created_at AS date, '#1D9E75' AS color
       FROM paiements p ORDER BY p.created_at DESC LIMIT 3)
      ORDER BY date DESC LIMIT 6
    `);

    res.json({
      stats: {
        total_eleves:      eleveRow.total,
        total_enseignants: ensRow.total,
        total_classes:     classeRow.total,
        total_paiements:   payRow.total,
        absences_semaine:  absRow.total,
        repartition,
        activites,
      }
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports.dashboard = { getDashboard };


// =============================================
// controllers/notifications.controller.js
// =============================================

const getNotifs = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE utilisateur_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json({ notifications: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const markAllRead = async (req, res) => {
  try {
    await db.query('UPDATE notifications SET lu = 1 WHERE utilisateur_id = ?', [req.user.id]);
    res.json({ message: 'Toutes les notifications marquées comme lues' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports.notifications = { getAll: getNotifs, markAllRead };