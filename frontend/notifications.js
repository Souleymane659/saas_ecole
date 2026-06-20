/* =============================================
   js/pages/notifications.js
   ============================================= */
let notificationsData = [];

async function loadNotifications() {
  try {
    const data = await API.getNotifications();
    notificationsData = data.notifications || [];
    renderNotificationsPage(notificationsData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderNotificationsPage(notifications) {
  const unreadCount = notifications.filter(n => !n.lu).length;
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div>
        <h2>Notifications</h2>
        <p>${notifications.length} notification(s) • ${unreadCount} non lue(s)</p>
      </div>
      ${unreadCount > 0 ? `<button class="btn-secondary" onclick="markAllAsRead()"><i class="fas fa-check-double"></i> Tout marquer comme lu</button>` : ''}
    </div>
    <div class="card">
      <div id="notifications-list">
        ${renderNotificationsList(notifications)}
      </div>
    </div>
  `;
}

function renderNotificationsList(notifications) {
  if (!notifications.length) return '<div class="empty-state"><i class="fas fa-bell"></i><p>Aucune notification</p></div>';
  return notifications.map(n => `
    <div class="notif-item ${n.lu ? '' : 'unread'}" onclick="viewNotification(${n.id})">
      <div class="notif-icon notif-${n.type || 'info'}">
        <i class="fas fa-${n.type === 'success' ? 'check' : n.type === 'warning' ? 'exclamation' : n.type === 'danger' ? 'times' : 'info'}-circle"></i>
      </div>
      <div class="notif-content">
        <div class="notif-title">${escapeHTML(n.titre)}</div>
        <div class="notif-message">${escapeHTML(n.message)}</div>
        <div class="notif-time">${formatDate(n.created_at)}</div>
      </div>
      ${!n.lu ? '<div class="notif-unread-dot"></div>' : ''}
    </div>
  `).join('');
}

async function viewNotification(id) {
  try {
    await API.put(`/notifications/${id}/lu`);
    const n = notificationsData.find(notif => notif.id === id);
    if (n) {
      n.lu = 1;
      renderNotificationsPage(notificationsData);
    }
  } catch (e) { showToast(e.message, 'error'); }
}

async function markAllAsRead() {
  try {
    await API.markAllRead();
    notificationsData.forEach(n => n.lu = 1);
    renderNotificationsPage(notificationsData);
    showToast('Toutes les notifications marquées comme lues', 'success');
  } catch (e) { showToast(e.message, 'error'); }
}
