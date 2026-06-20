/* =============================================
   js/auth.js — Authentification JWT
   ============================================= */

const Auth = {
  user: null,

  init() {
    const token = localStorage.getItem('token');
    if (token) {
      this.loadUser();
    } else {
      this.showLoginPage();
    }
  },

  async loadUser() {
    try {
      const data = await API.me();
      this.user = data.user;
      this.showApp();
    } catch {
      this.showLoginPage();
    }
  },

  showLoginPage() {
    document.getElementById('login-page').style.display = 'flex';
    document.getElementById('app').style.display = 'none';
  },

  showApp() {
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    this.updateSidebar();
    App.init();
  },

  updateSidebar() {
    const u = this.user;
    if (!u) return;
    const initials = `${u.prenom[0]}${u.nom[0]}`.toUpperCase();
    document.getElementById('sidebar-avatar').textContent = initials;
    document.getElementById('topbar-avatar').textContent = initials;
    document.getElementById('sidebar-name').textContent = `${u.prenom} ${u.nom}`;
    document.getElementById('sidebar-role').textContent = u.role.charAt(0).toUpperCase() + u.role.slice(1);

    // Masquer les éléments admin selon le rôle
    if (u.role !== 'admin') {
      document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
    }
  },

  logout() {
    localStorage.removeItem('token');
    this.user = null;
    this.showLoginPage();
  },

  hasRole(...roles) {
    return this.user && roles.includes(this.user.role);
  }
};

/* ---- Gestion du formulaire de connexion ---- */
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const btnText = document.getElementById('login-btn-text');
  const spinner = document.getElementById('login-spinner');
  const errorBox = document.getElementById('login-error');

  errorBox.style.display = 'none';
  btnText.style.display = 'none';
  spinner.style.display = 'inline-block';

  try {
    const data = await API.login({ email, mot_de_passe: password });
    localStorage.setItem('token', data.token);
    Auth.user = data.user;
    Auth.showApp();
  } catch (err) {
    errorBox.textContent = err.message || 'Identifiants incorrects';
    errorBox.style.display = 'block';
  } finally {
    btnText.style.display = 'inline';
    spinner.style.display = 'none';
  }
});

function logout() {
  if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
    Auth.logout();
  }
}

function togglePassword(id) {
  const input = document.getElementById(id);
  input.type = input.type === 'password' ? 'text' : 'password';
}