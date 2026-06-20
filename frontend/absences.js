/* =============================================
   js/pages/absences.js
   ============================================= */
async function loadAbsences() {
  try {
    const data = await API.getAbsences();
    const absences = data.absences || [];
    document.getElementById('page-content').innerHTML = `
      <div class="page-header">
        <div><h2>Absences</h2><p>${absences.length} absence(s)</p></div>
        ${Auth.hasRole('admin','directeur','enseignant') ? `<button class="btn-primary" onclick="openAbsenceModal()"><i class="fas fa-plus"></i> Signaler une absence</button>` : ''}
      </div>
      <div class="card">
        ${renderAbsencesTable(absences)}
      </div>
    `;
  } catch (err) { document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`; }
}

function renderAbsencesTable(absences) {
  if (!absences.length) return '<div class="empty-state"><i class="fas fa-calendar-check"></i><p>Aucune absence enregistrée</p></div>';
  const rows = absences.map(a => `
    <tr>
      <td>${escapeHTML(a.eleve_prenom)} ${escapeHTML(a.eleve_nom)}</td>
      <td>${escapeHTML(a.classe_nom)||'—'}</td>
      <td>${formatDate(a.date_absence)}</td>
      <td>${a.heure_debut ? `${a.heure_debut} – ${a.heure_fin}` : '—'}</td>
      <td>${a.justifiee ? '<span class="badge badge-success">Justifiée</span>' : '<span class="badge badge-danger">Non justifiée</span>'}</td>
      <td>${escapeHTML(a.motif)||'—'}</td>
      <td>
        <button class="btn-icon edit" onclick="justifyAbsence(${a.id},${a.justifiee})"><i class="fas fa-${a.justifiee ? 'times' : 'check'}"></i></button>
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deleteAbsence(${a.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Élève','Classe','Date','Heure','Statut','Motif','Actions'], rows);
}

async function openAbsenceModal() {
  let eleves = [];
  try { const d = await API.getEleves(); eleves = d.eleves; } catch {}
  const body = `
    <div class="form-group"><label>Élève *</label>
      <select id="abs-eleve">
        <option value="">-- Sélectionner --</option>
        ${eleves.map(e => `<option value="${e.id}">${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Date *</label><input type="date" id="abs-date" /></div>
      <div class="form-group"><label>Justifiée</label>
        <select id="abs-justifiee"><option value="0">Non</option><option value="1">Oui</option></select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Heure début</label><input type="time" id="abs-hdebut" /></div>
      <div class="form-group"><label>Heure fin</label><input type="time" id="abs-hfin" /></div>
    </div>
    <div class="form-group"><label>Motif</label><textarea id="abs-motif"></textarea></div>
    <div id="abs-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal('Signaler une absence', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveAbsence()"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function saveAbsence() {
  const errBox = document.getElementById('abs-error');
  errBox.style.display = 'none';
  const payload = {
    eleve_id: document.getElementById('abs-eleve').value,
    date_absence: document.getElementById('abs-date').value,
    justifiee: document.getElementById('abs-justifiee').value,
    heure_debut: document.getElementById('abs-hdebut').value || null,
    heure_fin: document.getElementById('abs-hfin').value || null,
    motif: document.getElementById('abs-motif').value.trim(),
  };
  try {
    await API.createAbsence(payload);
    showToast('Absence enregistrée', 'success');
    closeModal(); loadAbsences();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function justifyAbsence(id, current) {
  try {
    await API.updateAbsence(id, { justifiee: current ? 0 : 1 });
    showToast('Mise à jour effectuée', 'success');
    loadAbsences();
  } catch (e) { showToast(e.message, 'error'); }
}

async function deleteAbsence(id) {
  if (!confirm('Supprimer cette absence ?')) return;
  try { await API.deleteAbsence(id); showToast('Supprimée', 'success'); loadAbsences(); }
  catch (e) { showToast(e.message, 'error'); }
}

/* =============================================
   js/pages/emploidutemps.js
   ============================================= */
async function loadEmploiDuTemps() {
  let classes = [];
  try { const d = await API.getClasses(); classes = d.classes; } catch {}

  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Emploi du temps</h2></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openEmploiModal()"><i class="fas fa-plus"></i> Ajouter un créneau</button>` : ''}
    </div>
    <div class="card">
      <div class="card-header">
        <div class="filter-bar" style="margin:0">
          <select class="filter-select" id="edt-classe" onchange="loadEmploiByClasse(this.value)">
            <option value="">-- Choisir une classe --</option>
            ${classes.map(c => `<option value="${c.id}">${escapeHTML(c.nom)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div id="edt-content" style="padding:1.25rem">
        <div class="empty-state"><i class="fas fa-calendar-alt"></i><p>Sélectionnez une classe pour voir son emploi du temps</p></div>
      </div>
    </div>
  `;
}

async function loadEmploiByClasse(classeId) {
  if (!classeId) return;
  try {
    const data = await API.getEmploi(`?classe_id=${classeId}`);
    const creneaux = data.emploi || [];
    renderEmploiDuTemps(creneaux);
  } catch (e) { showToast(e.message, 'error'); }
}

function renderEmploiDuTemps(creneaux) {
  const jours = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
  const heures = ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'];

  let html = `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">
    <thead><tr><th style="width:70px;padding:8px">Heure</th>
    ${jours.map(j => `<th style="padding:8px;background:var(--primary);color:#fff;border-radius:4px">${j}</th>`).join('')}
    </tr></thead><tbody>`;

  heures.forEach(h => {
    html += `<tr><td style="padding:6px;font-size:11px;color:var(--text-muted);text-align:center;font-weight:600">${h}</td>`;
    jours.forEach(j => {
      const c = creneaux.find(x => x.jour === j && x.heure_debut === h);
      html += `<td style="padding:3px;vertical-align:top;border:1px solid var(--border)">`;
      if (c) {
        html += `<div style="background:var(--primary-light);border-left:3px solid var(--primary);border-radius:4px;padding:5px;font-size:11px">
          <strong style="color:var(--primary-dark)">${escapeHTML(c.matiere_nom)}</strong><br>
          <span style="color:var(--text-muted)">${escapeHTML(c.enseignant_prenom)} ${escapeHTML(c.enseignant_nom)}</span>
          ${c.salle ? `<br><span>Salle: ${escapeHTML(c.salle)}</span>` : ''}
          ${Auth.hasRole('admin','directeur') ? `<br><button class="btn-icon delete" style="padding:1px 4px;font-size:10px" onclick="deleteEmploi(${c.id})"><i class="fas fa-times"></i></button>` : ''}
        </div>`;
      }
      html += `</td>`;
    });
    html += `</tr>`;
  });
  html += `</tbody></table></div>`;
  document.getElementById('edt-content').innerHTML = html;
}

async function openEmploiModal() {
  let classes = [], matieres = [], enseignants = [];
  try {
    const [dc, dm, de] = await Promise.all([API.getClasses(), API.getMatieres(), API.getEnseignants()]);
    classes = dc.classes; matieres = dm.matieres; enseignants = de.enseignants;
  } catch {}
  const jours = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
  const body = `
    <div class="form-group"><label>Classe *</label>
      <select id="edt-cl">${classes.map(c=>`<option value="${c.id}">${escapeHTML(c.nom)}</option>`).join('')}</select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Matière *</label>
        <select id="edt-mat">${matieres.map(m=>`<option value="${m.id}">${escapeHTML(m.nom)}</option>`).join('')}</select>
      </div>
      <div class="form-group"><label>Enseignant *</label>
        <select id="edt-ens">${enseignants.map(e=>`<option value="${e.id}">${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}</select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Jour *</label>
        <select id="edt-jour">${jours.map(j=>`<option value="${j}">${j}</option>`).join('')}</select>
      </div>
      <div class="form-group"><label>Salle</label><input type="text" id="edt-salle" placeholder="Ex: A101" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Heure début *</label><input type="time" id="edt-hdebut" /></div>
      <div class="form-group"><label>Heure fin *</label><input type="time" id="edt-hfin" /></div>
    </div>
    <div id="edt-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal('Ajouter un créneau', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveEmploi()"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function saveEmploi() {
  const errBox = document.getElementById('edt-error');
  errBox.style.display = 'none';
  const classeId = document.getElementById('edt-cl').value;
  const payload = {
    classe_id: classeId,
    matiere_id: document.getElementById('edt-mat').value,
    enseignant_id: document.getElementById('edt-ens').value,
    jour: document.getElementById('edt-jour').value,
    salle: document.getElementById('edt-salle').value.trim(),
    heure_debut: document.getElementById('edt-hdebut').value,
    heure_fin: document.getElementById('edt-hfin').value,
    annee_scolaire_id: 1,
  };
  try {
    await API.createEmploi(payload);
    showToast('Créneau ajouté', 'success');
    closeModal();
    loadEmploiByClasse(classeId);
    document.getElementById('edt-classe').value = classeId;
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deleteEmploi(id) {
  if (!confirm('Supprimer ce créneau ?')) return;
  try {
    await API.deleteEmploi(id);
    showToast('Créneau supprimé', 'success');
    const classeId = document.getElementById('edt-classe').value;
    if (classeId) loadEmploiByClasse(classeId);
  } catch (e) { showToast(e.message, 'error'); }
}

/* =============================================
   js/pages/paiements.js
   ============================================= */
async function loadPaiements() {
  try {
    const data = await API.getPaiements();
    const paiements = data.paiements || [];
    const total = paiements.reduce((s, p) => s + parseFloat(p.montant||0), 0);
    document.getElementById('page-content').innerHTML = `
      <div class="page-header">
        <div><h2>Paiements</h2><p>Total collecté : <strong>${formatMoney(total)}</strong></p></div>
        ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openPaiementModal()"><i class="fas fa-plus"></i> Enregistrer un paiement</button>` : ''}
      </div>
      <div class="card">
        ${renderPaiementsTable(paiements)}
      </div>
    `;
  } catch (err) { document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`; }
}

function renderPaiementsTable(paiements) {
  if (!paiements.length) return '<div class="empty-state"><i class="fas fa-credit-card"></i><p>Aucun paiement</p></div>';
  const rows = paiements.map(p => `
    <tr>
      <td>${escapeHTML(p.eleve_prenom)} ${escapeHTML(p.eleve_nom)}</td>
      <td>${formatMoney(p.montant)}</td>
      <td><span class="badge badge-info">${p.type_paiement}</span></td>
      <td>${p.mode_paiement}</td>
      <td>${badgeStatut(p.statut)}</td>
      <td>${escapeHTML(p.reference)||'—'}</td>
      <td>${formatDate(p.date_paiement)}</td>
    </tr>
  `);
  return renderTable(['Élève','Montant','Type','Mode','Statut','Référence','Date'], rows);
}

async function openPaiementModal() {
  let eleves = [], periodes = [];
  try {
    const [de, dp] = await Promise.all([API.getEleves(), API.getPeriodes()]);
    eleves = de.eleves; periodes = dp.periodes;
  } catch {}
  const body = `
    <div class="form-group"><label>Élève *</label>
      <select id="pay-eleve">
        <option value="">-- Sélectionner --</option>
        ${eleves.map(e => `<option value="${e.id}">${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Montant (FCFA) *</label><input type="number" id="pay-montant" min="0" /></div>
      <div class="form-group"><label>Type *</label>
        <select id="pay-type">
          <option value="inscription">Inscription</option>
          <option value="scolarite">Scolarité</option>
          <option value="cantine">Cantine</option>
          <option value="transport">Transport</option>
          <option value="autre">Autre</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Mode de paiement</label>
        <select id="pay-mode">
          <option value="especes">Espèces</option>
          <option value="mobile_money">Mobile Money</option>
          <option value="virement">Virement</option>
          <option value="cheque">Chèque</option>
        </select>
      </div>
      <div class="form-group"><label>Date *</label><input type="date" id="pay-date" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Période</label>
        <select id="pay-periode">
          <option value="">—</option>
          ${periodes.map(p => `<option value="${p.id}">${escapeHTML(p.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Référence</label><input type="text" id="pay-ref" /></div>
    </div>
    <div id="pay-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal('Enregistrer un paiement', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="savePaiement()"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function savePaiement() {
  const errBox = document.getElementById('pay-error');
  errBox.style.display = 'none';
  const payload = {
    eleve_id: document.getElementById('pay-eleve').value,
    montant: document.getElementById('pay-montant').value,
    type_paiement: document.getElementById('pay-type').value,
    mode_paiement: document.getElementById('pay-mode').value,
    date_paiement: document.getElementById('pay-date').value,
    periode_id: document.getElementById('pay-periode').value || null,
    reference: document.getElementById('pay-ref').value.trim() || null,
  };
  try {
    await API.createPaiement(payload);
    showToast('Paiement enregistré', 'success');
    closeModal(); loadPaiements();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

/* =============================================
   js/pages/messages.js
   ============================================= */
async function loadMessages() {
  try {
    const data = await API.getMessages();
    const messages = data.messages || [];
    document.getElementById('page-content').innerHTML = `
      <div class="page-header">
        <div><h2>Messagerie</h2></div>
        <button class="btn-primary" onclick="openMessageModal()"><i class="fas fa-paper-plane"></i> Nouveau message</button>
      </div>
      <div class="card">
        ${renderMessagesTable(messages)}
      </div>
    `;
  } catch (err) { document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`; }
}

function renderMessagesTable(messages) {
  if (!messages.length) return '<div class="empty-state"><i class="fas fa-envelope-open"></i><p>Aucun message</p></div>';
  const rows = messages.map(m => `
    <tr style="${!m.lu ? 'font-weight:600;' : ''}">
      <td>${escapeHTML(m.expediteur_prenom)} ${escapeHTML(m.expediteur_nom)}</td>
      <td>${escapeHTML(m.sujet)}</td>
      <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(m.contenu)}</td>
      <td>${m.lu ? '<span class="badge badge-success">Lu</span>' : '<span class="badge badge-warning">Non lu</span>'}</td>
      <td>${formatDate(m.created_at)}</td>
      <td>
        <button class="btn-icon" onclick="viewMessage(${m.id})"><i class="fas fa-eye"></i></button>
      </td>
    </tr>
  `);
  return renderTable(['Expéditeur','Sujet','Aperçu','Statut','Date','Action'], rows);
}

async function viewMessage(id) {
  try {
    const d = await API.get(`/messages/${id}`);
    const m = d.message;
    await API.markRead(id);
    openModal(`Message : ${escapeHTML(m.sujet)}`, `
      <p><strong>De :</strong> ${escapeHTML(m.expediteur_prenom)} ${escapeHTML(m.expediteur_nom)}</p>
      <p><strong>Date :</strong> ${formatDate(m.created_at)}</p>
      <hr style="margin:1rem 0;border-color:var(--border)">
      <div style="line-height:1.8">${escapeHTML(m.contenu)}</div>
    `, `<button class="btn-secondary" onclick="closeModal()">Fermer</button>`);
    loadMessages();
  } catch (e) { showToast(e.message, 'error'); }
}

async function openMessageModal() {
  let utilisateurs = [];
  try { const d = await API.getUtilisateurs(); utilisateurs = d.utilisateurs; } catch {}
  const body = `
    <div class="form-group"><label>Destinataire *</label>
      <select id="msg-dest">
        <option value="">-- Sélectionner --</option>
        ${utilisateurs.filter(u => u.id !== Auth.user?.id).map(u => `<option value="${u.id}">${escapeHTML(u.prenom)} ${escapeHTML(u.nom)} (${u.role})</option>`).join('')}
      </select>
    </div>
    <div class="form-group"><label>Sujet *</label><input type="text" id="msg-sujet" /></div>
    <div class="form-group"><label>Message *</label><textarea id="msg-contenu" rows="5"></textarea></div>
    <div id="msg-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal('Nouveau message', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="sendMessage()"><i class="fas fa-paper-plane"></i> Envoyer</button>
  `);
}

async function sendMessage() {
  const errBox = document.getElementById('msg-error');
  errBox.style.display = 'none';
  const payload = {
    destinataire_id: document.getElementById('msg-dest').value,
    sujet: document.getElementById('msg-sujet').value.trim(),
    contenu: document.getElementById('msg-contenu').value.trim(),
  };
  try {
    await API.sendMessage(payload);
    showToast('Message envoyé', 'success');
    closeModal(); loadMessages();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

/* =============================================
   js/pages/utilisateurs.js
   ============================================= */
async function loadUtilisateurs() {
  if (!Auth.hasRole('admin')) {
    document.getElementById('page-content').innerHTML = '<div class="alert alert-danger">Accès réservé aux administrateurs.</div>';
    return;
  }
  try {
    const data = await API.getUtilisateurs();
    const users = data.utilisateurs || [];
    document.getElementById('page-content').innerHTML = `
      <div class="page-header">
        <div><h2>Utilisateurs</h2><p>${users.length} utilisateur(s)</p></div>
        <button class="btn-primary" onclick="openUtilisateurModal()"><i class="fas fa-plus"></i> Nouvel utilisateur</button>
      </div>
      <div class="card">
        ${renderUsersTable(users)}
      </div>
    `;
  } catch (err) { document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`; }
}

function renderUsersTable(users) {
  if (!users.length) return '<div class="empty-state"><i class="fas fa-users"></i><p>Aucun utilisateur</p></div>';
  const rows = users.map(u => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          <div class="user-avatar" style="width:32px;height:32px;font-size:11px">${u.prenom[0]}${u.nom[0]}</div>
          <div>
            <div style="font-weight:600">${escapeHTML(u.prenom)} ${escapeHTML(u.nom)}</div>
            <div class="text-muted" style="font-size:11px">${escapeHTML(u.email)}</div>
          </div>
        </div>
      </td>
      <td>${badgeRole(u.role)}</td>
      <td>${u.actif ? '<span class="badge badge-success">Actif</span>' : '<span class="badge badge-danger">Inactif</span>'}</td>
      <td>${formatDate(u.created_at)}</td>
      <td>
        <button class="btn-icon edit" onclick="editUtilisateur(${u.id})"><i class="fas fa-edit"></i></button>
        ${u.id !== Auth.user?.id ? `<button class="btn-icon delete" onclick="deleteUtilisateur(${u.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Utilisateur','Rôle','Statut','Créé le','Actions'], rows);
}

function openUtilisateurModal(user = null) {
  const isEdit = !!user;
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Prénom *</label><input type="text" id="u-prenom" value="${user?.prenom||''}" /></div>
      <div class="form-group"><label>Nom *</label><input type="text" id="u-nom" value="${user?.nom||''}" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Email *</label><input type="email" id="u-email" value="${user?.email||''}" /></div>
      <div class="form-group"><label>Téléphone</label><input type="text" id="u-telephone" value="${user?.telephone||''}" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Rôle *</label>
        <select id="u-role">
          <option value="admin" ${user?.role==='admin'?'selected':''}>Administrateur</option>
          <option value="directeur" ${user?.role==='directeur'?'selected':''}>Directeur</option>
          <option value="enseignant" ${user?.role==='enseignant'?'selected':''}>Enseignant</option>
          <option value="eleve" ${user?.role==='eleve'?'selected':''}>Élève</option>
          <option value="parent" ${user?.role==='parent'?'selected':''}>Parent</option>
        </select>
      </div>
      <div class="form-group"><label>Statut</label>
        <select id="u-actif">
          <option value="1" ${user?.actif?'selected':''}>Actif</option>
          <option value="0" ${!user?.actif?'selected':''}>Inactif</option>
        </select>
      </div>
    </div>
    ${!isEdit ? `<div class="form-group"><label>Mot de passe *</label><input type="password" id="u-mdp" /></div>` : ''}
    <div id="u-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier utilisateur' : 'Nouvel utilisateur', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveUtilisateur(${user?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editUtilisateur(id) {
  try { const d = await API.get(`/utilisateurs/${id}`); openUtilisateurModal(d.utilisateur); }
  catch (e) { showToast(e.message, 'error'); }
}

async function saveUtilisateur(id) {
  const errBox = document.getElementById('u-error');
  errBox.style.display = 'none';
  const payload = {
    prenom: document.getElementById('u-prenom').value.trim(),
    nom: document.getElementById('u-nom').value.trim(),
    email: document.getElementById('u-email').value.trim(),
    telephone: document.getElementById('u-telephone').value.trim(),
    role: document.getElementById('u-role').value,
    actif: document.getElementById('u-actif').value,
  };
  if (!id) payload.mot_de_passe = document.getElementById('u-mdp').value;
  try {
    if (id) await API.updateUtilisateur(id, payload);
    else await API.createUtilisateur(payload);
    showToast('Utilisateur enregistré', 'success');
    closeModal(); loadUtilisateurs();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deleteUtilisateur(id) {
  if (!confirm('Supprimer cet utilisateur définitivement ?')) return;
  try { await API.deleteUtilisateur(id); showToast('Supprimé', 'success'); loadUtilisateurs(); }
  catch (e) { showToast(e.message, 'error'); }
}