/* =============================================
   js/api.js — Module HTTP avec JWT
   ============================================= */

const API_BASE = 'http://localhost:3000/api';

const API = {
  /* ---- Requête générique ---- */
  async request(method, endpoint, data = null) {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const config = { method, headers };
    if (data && method !== 'GET') config.body = JSON.stringify(data);

    const res = await fetch(`${API_BASE}${endpoint}`, config);

    const json = await res.json();
    
    // Only logout if token was provided but invalid (expired)
    // Don't logout for 401 on login attempts (no prior token)
    if (res.status === 401 && token && endpoint !== '/auth/login') {
      Auth.logout();
      return;
    }

    if (!res.ok) throw new Error(json.message || 'Erreur serveur');
    return json;
  },

  get:    (url)       => API.request('GET',    url),
  post:   (url, data) => API.request('POST',   url, data),
  put:    (url, data) => API.request('PUT',    url, data),
  delete: (url)       => API.request('DELETE', url),

  /* ---- Auth ---- */
  login:   (data)  => API.post('/auth/login', data),
  me:      ()      => API.get('/auth/me'),

  /* ---- Élèves ---- */
  getEleves:    (params = '') => API.get(`/eleves${params}`),
  getEleve:     (id)          => API.get(`/eleves/${id}`),
  createEleve:  (data)        => API.post('/eleves', data),
  updateEleve:  (id, data)    => API.put(`/eleves/${id}`, data),
  deleteEleve:  (id)          => API.delete(`/eleves/${id}`),
  uploadElevePhoto: (id, file) => {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('photo', file);
    return fetch(`${API_BASE}/eleves/${id}/photo`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    }).then(res => res.json()).then(json => {
      if (!res.ok) throw new Error(json.message || 'Erreur serveur');
      return json;
    });
  },
  deleteElevePhoto: (id) => API.delete(`/eleves/${id}/photo`),

  /* ---- Enseignants ---- */
  getEnseignants:   (params = '') => API.get(`/enseignants${params}`),
  getEnseignant:    (id)          => API.get(`/enseignants/${id}`),
  createEnseignant: (data)        => API.post('/enseignants', data),
  updateEnseignant: (id, data)    => API.put(`/enseignants/${id}`, data),
  deleteEnseignant: (id)          => API.delete(`/enseignants/${id}`),

  /* ---- Classes ---- */
  getClasses:    (params = '') => API.get(`/classes${params}`),
  getClasse:     (id)          => API.get(`/classes/${id}`),
  createClasse:  (data)        => API.post('/classes', data),
  updateClasse:  (id, data)    => API.put(`/classes/${id}`, data),
  deleteClasse:  (id)          => API.delete(`/classes/${id}`),

  /* ---- Matières ---- */
  getMatieres:   (params = '') => API.get(`/matieres${params}`),
  getMatiere:    (id)          => API.get(`/matieres/${id}`),
  createMatiere: (data)        => API.post('/matieres', data),
  updateMatiere: (id, data)    => API.put(`/matieres/${id}`, data),
  deleteMatiere: (id)          => API.delete(`/matieres/${id}`),

  /* ---- Notes ---- */
  getNotes:    (params = '') => API.get(`/notes${params}`),
  createNote:  (data)        => API.post('/notes', data),
  updateNote:  (id, data)    => API.put(`/notes/${id}`, data),
  deleteNote:  (id)          => API.delete(`/notes/${id}`),

  /* ---- Absences ---- */
  getAbsences:   (params = '') => API.get(`/absences${params}`),
  createAbsence: (data)        => API.post('/absences', data),
  updateAbsence: (id, data)    => API.put(`/absences/${id}`, data),
  deleteAbsence: (id)          => API.delete(`/absences/${id}`),

  /* ---- Emploi du temps ---- */
  getEmploi:    (params = '') => API.get(`/emploidutemps${params}`),
  createEmploi: (data)        => API.post('/emploidutemps', data),
  updateEmploi: (id, data)    => API.put(`/emploidutemps/${id}`, data),
  deleteEmploi: (id)          => API.delete(`/emploidutemps/${id}`),

  /* ---- Paiements ---- */
  getPaiements:    (params = '') => API.get(`/paiements${params}`),
  createPaiement:  (data)        => API.post('/paiements', data),
  updatePaiement:  (id, data)    => API.put(`/paiements/${id}`, data),

  /* ---- Messages ---- */
  getMessages:   (params = '') => API.get(`/messages${params}`),
  sendMessage:   (data)        => API.post('/messages', data),
  markRead:      (id)          => API.put(`/messages/${id}/lu`, {}),

  /* ---- Utilisateurs ---- */
  getUtilisateurs:   (params = '') => API.get(`/utilisateurs${params}`),
  createUtilisateur: (data)        => API.post('/utilisateurs', data),
  updateUtilisateur: (id, data)    => API.put(`/utilisateurs/${id}`, data),
  deleteUtilisateur: (id)          => API.delete(`/utilisateurs/${id}`),

  /* ---- Dashboard ---- */
  getDashboard: () => API.get('/dashboard'),

  /* ---- Notifications ---- */
  getNotifications: () => API.get('/notifications'),
  markAllRead:      () => API.put('/notifications/lire-tout', {}),

  /* ---- Niveaux & Périodes ---- */
  getNiveaux:  () => API.get('/niveaux'),
  createNiveau: (data) => API.post('/niveaux', data),
  updateNiveau: (id, data) => API.put(`/niveaux/${id}`, data),
  deleteNiveau: (id) => API.delete(`/niveaux/${id}`),
  getPeriodes: () => API.get('/periodes'),
  getPeriode: (id) => API.get(`/periodes/${id}`),
  createPeriode: (data) => API.post('/periodes', data),
  updatePeriode: (id, data) => API.put(`/periodes/${id}`, data),
  deletePeriode: (id) => API.delete(`/periodes/${id}`),

  /* ---- Années Scolaires ---- */
  getAnneesScolaires: () => API.get('/annees-scolaires'),
  getAnneeScolaire: (id) => API.get(`/annees-scolaires/${id}`),
  getAnneeScolaireActive: () => API.get('/annees-scolaires/active'),
  createAnneeScolaire: (data) => API.post('/annees-scolaires', data),
  updateAnneeScolaire: (id, data) => API.put(`/annees-scolaires/${id}`, data),
  activateAnneeScolaire: (id) => API.put(`/annees-scolaires/${id}/activate`, {}),
  deleteAnneeScolaire: (id) => API.delete(`/annees-scolaires/${id}`),

  /* ---- Bulletins ---- */
  getBulletins: (params = '') => API.get(`/bulletins${params}`),
  getBulletin: (id) => API.get(`/bulletins/${id}`),
  createBulletin: (data) => API.post('/bulletins', data),
  updateBulletin: (id, data) => API.put(`/bulletins/${id}`, data),
  validerBulletin: (id) => API.put(`/bulletins/${id}/valider`, {}),
  deleteBulletin: (id) => API.delete(`/bulletins/${id}`),

  /* ---- Enseignant-Matière ---- */
  getEnseignantMatiere: (params = '') => API.get(`/enseignant-matiere${params}`),
  getEnseignantMatiereOne: (id) => API.get(`/enseignant-matiere/${id}`),
  createEnseignantMatiere: (data) => API.post('/enseignant-matiere', data),
  deleteEnseignantMatiere: (id) => API.delete(`/enseignant-matiere/${id}`),
};