// =============================================
// controllers/eleves.controller.js
// =============================================

const bcrypt = require('bcryptjs');
const db     = require('../config/db');

const SELECT_ELEVE = `
  SELECT e.id, e.matricule, e.date_naissance, e.lieu_naissance, e.sexe,
         e.statut, e.classe_id, e.annee_scolaire_id, e.photo,
         u.id AS utilisateur_id, u.nom, u.prenom, u.email, u.telephone,
         c.nom AS classe_nom,
         pu.nom AS parent_nom, pu.prenom AS parent_prenom
  FROM eleves e
  JOIN utilisateurs u ON e.utilisateur_id = u.id
  LEFT JOIN classes c ON e.classe_id = c.id
  LEFT JOIN utilisateurs pu ON e.parent_id = pu.id
`;

// ---- GET /api/eleves ----
const getAll = async (req, res) => {
  try {
    const { search, classe_id, statut } = req.query;
    let sql = SELECT_ELEVE + ' WHERE 1=1';
    const params = [];

    if (search) {
      sql += ' AND (u.nom LIKE ? OR u.prenom LIKE ? OR e.matricule LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (classe_id) { sql += ' AND e.classe_id = ?'; params.push(classe_id); }
    if (statut)    { sql += ' AND e.statut = ?';    params.push(statut); }

    // Un élève ne voit que son propre profil
    if (req.user.role === 'eleve') {
      sql += ' AND u.id = ?'; params.push(req.user.id);
    }

    sql += ' ORDER BY u.prenom, u.nom';
    const [rows] = await db.query(sql, params);
    res.json({ eleves: rows });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- GET /api/eleves/:id ----
const getOne = async (req, res) => {
  try {
    const [rows] = await db.query(SELECT_ELEVE + ' WHERE e.id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Élève introuvable' });
    res.json({ eleve: rows[0] });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- Générer un matricule unique ----
const genMatricule = async () => {
  const year = new Date().getFullYear();
  const [rows] = await db.query('SELECT COUNT(*) AS cnt FROM eleves');
  const num = String(rows[0].cnt + 1).padStart(4, '0');
  return `EL-${year}-${num}`;
};

// ---- POST /api/eleves ----
const create = async (req, res) => {
  const { nom, prenom, email, mot_de_passe, date_naissance, lieu_naissance,
          sexe, classe_id, parent_id, statut, annee_scolaire_id, telephone } = req.body;

  if (!nom || !prenom || !date_naissance || !sexe) {
    return res.status(400).json({ message: 'Nom, prénom, date de naissance et sexe sont requis' });
  }
  if (!['M','F'].includes(sexe)) {
    return res.status(400).json({ message: 'Sexe invalide (M ou F)' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Créer le compte utilisateur
    const mdpHash = await bcrypt.hash(mot_de_passe || 'Ecole@2024', 10);
    const emailFinal = email || `${prenom.toLowerCase()}.${nom.toLowerCase()}@eleve.ecole.com`;

    const [uRes] = await conn.query(
      'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role, telephone) VALUES (?,?,?,?,?,?)',
      [nom.trim(), prenom.trim(), emailFinal.toLowerCase(), mdpHash, 'eleve', telephone||null]
    );
    const userId = uRes.insertId;

    const matricule = await genMatricule();

    // Récupérer l'année scolaire active si non fournie
    let annee = annee_scolaire_id;
    if (!annee) {
      const [anneeRows] = await conn.query('SELECT id FROM annees_scolaires WHERE active = 1 LIMIT 1');
      annee = anneeRows[0]?.id || 1;
    }

    const [eRes] = await conn.query(
      `INSERT INTO eleves (utilisateur_id, matricule, date_naissance, lieu_naissance, sexe,
        classe_id, parent_id, statut, annee_scolaire_id) VALUES (?,?,?,?,?,?,?,?,?)`,
      [userId, matricule, date_naissance, lieu_naissance||null, sexe,
       classe_id||null, parent_id||null, statut||'actif', annee]
    );

    await conn.commit();
    res.status(201).json({ message: 'Élève inscrit', id: eRes.insertId, matricule });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email déjà utilisé' });
    }
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
};

// ---- PUT /api/eleves/:id ----
const update = async (req, res) => {
  const { id } = req.params;
  const { nom, prenom, email, telephone, date_naissance, lieu_naissance,
          sexe, classe_id, statut } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM eleves WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Élève introuvable' });

    const userId = rows[0].utilisateur_id;

    // Mise à jour utilisateur
    await db.query(
      `UPDATE utilisateurs SET
        nom = COALESCE(?,nom), prenom = COALESCE(?,prenom),
        email = COALESCE(?,email), telephone = COALESCE(?,telephone)
       WHERE id = ?`,
      [nom||null, prenom||null, email||null, telephone||null, userId]
    );

    // Mise à jour élève
    await db.query(
      `UPDATE eleves SET
        date_naissance = COALESCE(?,date_naissance),
        lieu_naissance = COALESCE(?,lieu_naissance),
        sexe           = COALESCE(?,sexe),
        classe_id      = ?,
        statut         = COALESCE(?,statut)
       WHERE id = ?`,
      [date_naissance||null, lieu_naissance||null, sexe||null,
       classe_id||null, statut||null, id]
    );

    res.json({ message: 'Élève mis à jour' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ---- DELETE /api/eleves/:id ----
const remove = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const [rows] = await conn.query('SELECT utilisateur_id, photo FROM eleves WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Élève introuvable' });

    await conn.beginTransaction();
    await conn.query('DELETE FROM eleves WHERE id = ?', [req.params.id]);
    await conn.query('DELETE FROM utilisateurs WHERE id = ?', [rows[0].utilisateur_id]);
    await conn.commit();
    res.json({ message: 'Élève supprimé' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
};

// ---- POST /api/eleves/:id/photo ----
const uploadPhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Aucun fichier téléchargé' });
    }

    const [rows] = await db.query('SELECT photo FROM eleves WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Élève introuvable' });

    // Supprimer l'ancienne photo si elle existe
    if (rows[0].photo) {
      const fs = require('fs');
      const oldPhotoPath = path.join(__dirname, '..', rows[0].photo);
      if (fs.existsSync(oldPhotoPath)) {
        fs.unlinkSync(oldPhotoPath);
      }
    }

    const photoPath = '/uploads/eleves/' + req.file.filename;
    await db.query('UPDATE eleves SET photo = ? WHERE id = ?', [photoPath, req.params.id]);

    res.json({ message: 'Photo téléchargée avec succès', photo: photoPath });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ---- DELETE /api/eleves/:id/photo ----
const deletePhoto = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT photo FROM eleves WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Élève introuvable' });

    if (!rows[0].photo) {
      return res.status(404).json({ message: 'Aucune photo à supprimer' });
    }

    const fs = require('fs');
    const photoPath = path.join(__dirname, '..', rows[0].photo);
    if (fs.existsSync(photoPath)) {
      fs.unlinkSync(photoPath);
    }

    await db.query('UPDATE eleves SET photo = NULL WHERE id = ?', [req.params.id]);
    res.json({ message: 'Photo supprimée avec succès' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getAll, getOne, create, update, remove, uploadPhoto, deletePhoto };