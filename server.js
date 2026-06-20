require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');

const app = express();
app.use(cors());
app.use(express.json());

// Configuration du stockage des fichiers (photos élèves)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads', 'eleves');
    require('fs').mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'photo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Seuls les fichiers image (JPEG, JPG, PNG, GIF) sont autorisés'));
  }
});

// Servir les fichiers statiques du front-end et des uploads
const frontendPath = path.join(__dirname, 'frontend');
app.use(express.static(frontendPath));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Api routes
const authRoutes = require('./Routes/auth.routes');
const elevesRoutes = require('./Routes/eleves.routes');
const enseignantsRoutes = require('./Routes/enseignants.routes');
const classesRoutes = require('./Routes/classes.routes');
const matieresRoutes = require('./Routes/matières.routes');
const notesRoutes = require('./Routes/notes.routes');
const absencesRoutes = require('./Routes/absences.routes');
const emploiRoutes = require('./Routes/emploidutemps.routes');
const paiementsRoutes = require('./Routes/paiements.routes');
const messagesRoutes = require('./Routes/messages.routes');
const utilisateursRoutes = require('./Routes/utilisateurs.routes');
const dashboardRoutes = require('./Routes/tableaudebord.routes');
const niveauxRoutes = require('./Routes/niveaux.routes');
const periodesRoutes = require('./Routes/periodes.routes');
const notificationsRoutes = require('./Routes/notifications.routes');
const anneesScolairesRoutes = require('./Routes/annees_scolaires.routes');
const bulletinsRoutes = require('./Routes/bulletins.routes');
const enseignantMatiereRoutes = require('./Routes/enseignant_matiere.routes');

app.use('/api/auth', authRoutes);
app.use('/api/eleves', elevesRoutes);
app.use('/api/enseignants', enseignantsRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/matieres', matieresRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/absences', absencesRoutes);
app.use('/api/emploidutemps', emploiRoutes);
app.use('/api/paiements', paiementsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/utilisateurs', utilisateursRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/niveaux', niveauxRoutes);
app.use('/api/periodes', periodesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/annees-scolaires', anneesScolairesRoutes);
app.use('/api/bulletins', bulletinsRoutes);
app.use('/api/enseignant-matiere', enseignantMatiereRoutes);

// API 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route API introuvable' });
});

// Fallback : renvoyer index.html pour les routes SPA non /api
app.get(/^(?!\/api).*/, (req, res) => {
  if (path.extname(req.path)) {
    return res.status(404).send('Not found');
  }
  res.sendFile(path.join(frontendPath, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
