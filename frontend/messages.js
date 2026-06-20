/* =============================================
   js/pages/messages.js
   ============================================= */
let messagesData = [];
let currentBoite = 'recus';

async function loadMessages() {
  try {
    const data = await API.getMessages(`?boite=${currentBoite}`);
    messagesData = data.messages || [];
    renderMessagesPage(messagesData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderMessagesPage(messages) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Messagerie</h2><p>${messages.length} message(s)</p></div>
      <button class="btn-primary" onclick="openMessageModal()"><i class="fas fa-plus"></i> Nouveau message</button>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="filter-bar" style="margin:0;flex:1">
          <button class="btn-secondary ${currentBoite==='recus'?'active':''}" onclick="switchBoite('recus')"><i class="fas fa-inbox"></i> Reçus</button>
          <button class="btn-secondary ${currentBoite==='envoyes'?'active':''}" onclick="switchBoite('envoyes')"><i class="fas fa-paper-plane"></i> Envoyés</button>
        </div>
      </div>
      <div id="messages-table">
        ${renderMessagesTable(messages)}
      </div>
    </div>
  `;
}

function renderMessagesTable(messages) {
  if (!messages.length) return '<div class="empty-state"><i class="fas fa-envelope"></i><p>Aucun message</p></div>';
  const rows = messages.map(m => `
    <tr class="${m.lu ? '' : 'unread'}">
      <td>
        <div style="font-weight:600">${escapeHTML(m.sujet)}</div>
        <div class="text-muted" style="font-size:12px">${escapeHTML(m.contenu?.substring(0,50))}...</div>
      </td>
      <td>
        ${currentBoite === 'recus' 
          ? `${escapeHTML(m.expediteur_nom)} ${escapeHTML(m.expediteur_prenom)}`
          : `${escapeHTML(m.destinataire_nom)} ${escapeHTML(m.destinataire_prenom)}`}
      </td>
      <td>${formatDate(m.created_at)}</td>
      <td>
        <button class="btn-icon" onclick="viewMessage(${m.id})"><i class="fas fa-eye"></i></button>
        ${currentBoite === 'recus' && !m.lu ? `<button class="btn-icon success" onclick="markMessageRead(${m.id})"><i class="fas fa-check"></i></button>` : ''}
        <button class="btn-icon delete" onclick="deleteMessage(${m.id})"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `);
  return renderTable(['Sujet','Correspondant','Date','Actions'], rows);
}

function switchBoite(boite) {
  currentBoite = boite;
  loadMessages();
}

async function openMessageModal() {
  let utilisateurs = [];
  try {
    const d = await API.getUtilisateurs();
    utilisateurs = d.utilisateurs;
  } catch {}
  const body = `
    <div class="form-group"><label>Destinataire *</label>
      <select id="ms-destinataire">
        <option value="">-- Sélectionner --</option>
        ${utilisateurs.map(u => `<option value="${u.id}">${escapeHTML(u.prenom)} ${escapeHTML(u.nom)} (${u.role})</option>`).join('')}
      </select>
    </div>
    <div class="form-group"><label>Sujet *</label><input type="text" id="ms-sujet" /></div>
    <div class="form-group"><label>Message *</label><textarea id="ms-contenu" rows="5"></textarea></div>
    <div id="ms-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal('Nouveau message', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="sendMessage()"><i class="fas fa-paper-plane"></i> Envoyer</button>
  `);
}

async function sendMessage() {
  const errBox = document.getElementById('ms-error');
  errBox.style.display = 'none';
  const payload = {
    destinataire_id: document.getElementById('ms-destinataire').value,
    sujet: document.getElementById('ms-sujet').value.trim(),
    contenu: document.getElementById('ms-contenu').value.trim(),
  };
  try {
    await API.sendMessage(payload);
    showToast('Message envoyé', 'success');
    closeModal();
    currentBoite = 'envoyes';
    loadMessages();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function viewMessage(id) {
  try {
    const d = await API.getMessages(`/${id}`);
    const m = d.message;
    const body = `
      <div style="margin-bottom:1rem">
        <div style="font-size:18px;font-weight:700">${escapeHTML(m.sujet)}</div>
        <div class="text-muted">${currentBoite === 'recus' ? `De: ${escapeHTML(m.expediteur_nom)} ${escapeHTML(m.expediteur_prenom)}` : `À: ${escapeHTML(m.destinataire_nom)} ${escapeHTML(m.destinataire_prenom)}`}</div>
        <div class="text-muted">${formatDate(m.created_at)}</div>
      </div>
      <div style="padding:1rem;background:#f5f5f5;border-radius:8px">${escapeHTML(m.contenu)}</div>
    `;
    openModal('Message', body, `<button class="btn-secondary" onclick="closeModal()">Fermer</button>`);
    if (currentBoite === 'recus' && !m.lu) {
      await API.markRead(id);
      loadMessages();
    }
  } catch (e) { showToast(e.message, 'error'); }
}

async function markMessageRead(id) {
  try {
    await API.markRead(id);
    showToast('Marqué comme lu', 'success');
    loadMessages();
  } catch (e) { showToast(e.message, 'error'); }
}

async function deleteMessage(id) {
  if (!confirm('Supprimer ce message ?')) return;
  try { await API.delete(`/messages/${id}`); showToast('Supprimé', 'success'); loadMessages(); }
  catch (e) { showToast(e.message, 'error'); }
}
