/* =============================================
   js/app.js — Navigation & Utilitaires globaux
   ============================================= */

const App = {
  currentPage: 'dashboard',

  init() {
    this.loadNotifications();
    navigate('dashboard');
    this.initSearch();
  },

  initSearch() {
    let timer;
    document.getElementById('global-search').addEventListener('input', (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const q = e.target.value.trim();
        if (q.length >= 2) this.globalSearch(q);
      }, 400);
    });
  },

  globalSearch(q) {
    showToast(`Recherche : "${q}"`, 'info');
  },

  async loadNotifications() {
    try {
      const data = await API.getNotifications();
      const unread = data.notifications.filter(n => !n.lu);
      const countEl = document.getElementById('notif-count');
      if (unread.length > 0) {
        countEl.textContent = unread.length;
        countEl.style.display = 'flex';
      }
      const list = document.getElementById('notif-list');
      if (data.notifications.length === 0) {
        list.innerHTML = '<div class="empty-state"><p>Aucune notification</p></div>';
        return;
      }
      list.innerHTML = data.notifications.map(n => `
        <div class="notif-item ${n.lu ? '' : 'unread'}">
          <div class="notif-title">${n.titre}</div>
          <div>${n.message}</div>
          <div class="notif-time">${formatDate(n.created_at)}</div>
        </div>
      `).join('');
    } catch { /* silence */ }
  }
};

/* ---- Navigation ---- */
function navigate(page, params = {}) {
  App.currentPage = page;
  document.getElementById('page-content').innerHTML = '<div class="page-loader"><div class="loader"></div></div>';

  // Mettre à jour le menu actif
  document.querySelectorAll('#nav-menu a').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });

  // Titre
  const titles = {
    dashboard: 'Tableau de bord',
    eleves: 'Gestion des élèves',
    enseignants: 'Gestion des enseignants',
    classes: 'Gestion des classes',
    matieres: 'Matières',
    notes: 'Notes & Bulletins',
    absences: 'Gestion des absences',
    emploidutemps: 'Emploi du temps',
    paiements: 'Paiements',
    messages: 'Messagerie',
    niveaux: 'Niveaux',
    utilisateurs: 'Utilisateurs',
    annees_scolaires: 'Années Scolaires',
    bulletins: 'Bulletins',
    enseignant_matiere: 'Affectations Enseignant-Matière',
    notifications: 'Notifications',
    periodes: 'Périodes'
  };
  document.getElementById('page-title').textContent = titles[page] || page;

  // Appel de la fonction de chargement de page
  const pages = {
    dashboard:           loadDashboard,
    eleves:              loadEleves,
    enseignants:         loadEnseignants,
    classes:             loadClasses,
    matieres:            loadMatieres,
    notes:               loadNotes,
    absences:            loadAbsences,
    emploidutemps:       loadEmploiDuTemps,
    paiements:           loadPaiements,
    messages:            loadMessages,
    niveaux:             loadNiveaux,
    utilisateurs:        loadUtilisateurs,
    annees_scolaires:    loadAnneesScolaires,
    bulletins:           loadBulletins,
    enseignant_matiere:  loadEnseignantMatiere,
    notifications:       loadNotifications,
    periodes:            loadPeriodes,
  };

  if (pages[page]) {
    setTimeout(() => pages[page](params), 50);
  }

  // Fermer sidebar sur mobile
  if (window.innerWidth <= 768) closeSidebar();
}

/* ---- Sidebar mobile ---- */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar-overlay').classList.toggle('open');
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

/* ---- Notifications ---- */
function toggleNotifications() {
  const dd = document.getElementById('notif-dropdown');
  dd.style.display = dd.style.display === 'none' ? 'block' : 'none';
}

async function markAllRead() {
  await API.markAllRead();
  document.getElementById('notif-count').style.display = 'none';
  App.loadNotifications();
}

document.addEventListener('click', (e) => {
  const dd = document.getElementById('notif-dropdown');
  if (!e.target.closest('.topbar-notif') && !e.target.closest('.notif-dropdown')) {
    dd.style.display = 'none';
  }
});

/* ---- Modal ---- */
function openModal(title, bodyHTML, footerHTML = '') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHTML;
  document.getElementById('modal-footer').innerHTML = footerHTML;
  document.getElementById('modal-overlay').style.display = 'flex';
}

function closeModal() {
  document.getElementById('modal-overlay').style.display = 'none';
}

/* ---- Toast ---- */
function showToast(message, type = 'success') {
  const icons = { success: 'check-circle', error: 'times-circle', warning: 'exclamation-circle', info: 'info-circle' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas fa-${icons[type] || 'info-circle'} ${type}"></i> ${message}`;
  document.getElementById('toast-container').appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

/* ---- Utilitaires ---- */
function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR', { day:'2-digit', month:'short', year:'numeric' });
}

function formatMoney(n) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', minimumFractionDigits: 0 }).format(n || 0);
}

function formatNote(n) {
  if (n === null || n === undefined) return '—';
  const v = parseFloat(n);
  const color = v >= 10 ? '#1D9E75' : v >= 8 ? '#BA7517' : '#E24B4A';
  return `<span style="font-weight:700;color:${color}">${v.toFixed(2)}/20</span>`;
}

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function badgeRole(role) {
  const map = {
    admin: ['purple','Administrateur'],
    directeur: ['info','Directeur'],
    enseignant: ['success','Enseignant'],
    eleve: ['warning','Élève'],
    parent: ['','Parent']
  };
  const [cls, label] = map[role] || ['','Inconnu'];
  return `<span class="badge badge-${cls}">${label}</span>`;
}

function badgeStatut(s) {
  const map = {
    actif: 'success', paye: 'success',
    en_attente: 'warning', diplome: 'info',
    exclu: 'danger', transfere: 'warning', annule: 'danger'
  };
  return `<span class="badge badge-${map[s] || ''}">${s}</span>`;
}

/* ---- Tableau avec pagination ---- */
function renderTable(headers, rows, emptyMsg = 'Aucune donnée') {
  if (!rows.length) {
    return `<div class="empty-state"><i class="fas fa-inbox"></i><p>${emptyMsg}</p></div>`;
  }
  return `
    <div class="table-wrapper">
      <table>
        <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>
  `;
}

/* ---- Initialisation ---- */
Auth.init();