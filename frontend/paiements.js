/* =============================================
   js/pages/paiements.js
   ============================================= */
let paiementsData = [];

async function loadPaiements() {
  try {
    const data = await API.getPaiements();
    paiementsData = data.paiements || [];
    renderPaiementsPage(paiementsData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderPaiementsPage(paiements) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Paiements</h2><p>${paiements.length} paiement(s)</p></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openPaiementModal()"><i class="fas fa-plus"></i> Nouveau paiement</button>` : ''}
    </div>
    <div class="card">
      <div class="card-header">
        <div class="filter-bar" style="margin:0;flex:1">
          <select class="filter-select" id="filter-statut" onchange="filterPaiementsByStatut(this.value)">
            <option value="">Tous statuts</option>
            <option value="paye">Payé</option>
            <option value="en_attente">En attente</option>
            <option value="annule">Annulé</option>
          </select>
        </div>
      </div>
      <div id="paiements-table">
        ${renderPaiementsTable(paiements)}
      </div>
    </div>
  `;
}

function renderPaiementsTable(paiements) {
  if (!paiements.length) return '<div class="empty-state"><i class="fas fa-money-bill"></i><p>Aucun paiement</p></div>';
  const rows = paiements.map(p => `
    <tr>
      <td>${escapeHTML(p.eleve_nom)} ${escapeHTML(p.eleve_prenom)}</td>
      <td>${formatMoney(p.montant)}</td>
      <td><span class="badge badge-info">${p.type_paiement}</span></td>
      <td>${p.mode_paiement}</td>
      <td>${formatDate(p.date_paiement)}</td>
      <td>${badgeStatut(p.statut)}</td>
      <td>
        <button class="btn-icon edit" onclick="editPaiement(${p.id})"><i class="fas fa-edit"></i></button>
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deletePaiement(${p.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Élève','Montant','Type','Mode','Date','Statut','Actions'], rows);
}

function filterPaiementsByStatut(statut) {
  const filtered = statut ? paiementsData.filter(p => p.statut === statut) : paiementsData;
  document.getElementById('paiements-table').innerHTML = renderPaiementsTable(filtered);
}

async function openPaiementModal(paiement = null) {
  let eleves = [], periodes = [];
  try {
    const [de, dp] = await Promise.all([API.getEleves(), API.getPeriodes()]);
    eleves = de.eleves; periodes = dp.periodes;
  } catch {}
  const isEdit = !!paiement;
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Élève *</label>
        <select id="pa-eleve">
          <option value="">-- Sélectionner --</option>
          ${eleves.map(e => `<option value="${e.id}" ${paiement?.eleve_id==e.id?'selected':''}>${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Montant *</label><input type="number" id="pa-montant" value="${paiement?.montant||''}" step="0.01" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Type *</label>
        <select id="pa-type">
          <option value="inscription" ${paiement?.type_paiement=='inscription'?'selected':''}>Inscription</option>
          <option value="scolarite" ${paiement?.type_paiement=='scolarite'?'selected':''}>Scolarité</option>
          <option value="cantine" ${paiement?.type_paiement=='cantine'?'selected':''}>Cantine</option>
          <option value="transport" ${paiement?.type_paiement=='transport'?'selected':''}>Transport</option>
          <option value="autre" ${paiement?.type_paiement=='autre'?'selected':''}>Autre</option>
        </select>
      </div>
      <div class="form-group"><label>Mode *</label>
        <select id="pa-mode">
          <option value="especes" ${paiement?.mode_paiement=='especes'?'selected':''}>Espèces</option>
          <option value="virement" ${paiement?.mode_paiement=='virement'?'selected':''}>Virement</option>
          <option value="cheque" ${paiement?.mode_paiement=='cheque'?'selected':''}>Chèque</option>
          <option value="mobile_money" ${paiement?.mode_paiement=='mobile_money'?'selected':''}>Mobile Money</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Période</label>
        <select id="pa-periode">
          <option value="">-- Sélectionner --</option>
          ${periodes.map(p => `<option value="${p.id}" ${paiement?.periode_id==p.id?'selected':''}>${escapeHTML(p.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Date paiement *</label><input type="date" id="pa-date" value="${paiement?.date_paiement?.split('T')[0]||new Date().toISOString().split('T')[0]}" /></div>
    </div>
    <div class="form-group"><label>Référence</label><input type="text" id="pa-ref" value="${paiement?.reference||''}" /></div>
    <div class="form-group"><label>Notes</label><textarea id="pa-notes">${paiement?.notes||''}</textarea></div>
    <div id="pa-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier le paiement' : 'Nouveau paiement', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="savePaiement(${paiement?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editPaiement(id) {
  try { const d = await API.getPaiements(`/${id}`); openPaiementModal(d.paiement); }
  catch (e) { showToast(e.message, 'error'); }
}

async function savePaiement(id) {
  const errBox = document.getElementById('pa-error');
  errBox.style.display = 'none';
  const payload = {
    eleve_id: document.getElementById('pa-eleve').value,
    montant: document.getElementById('pa-montant').value,
    type_paiement: document.getElementById('pa-type').value,
    mode_paiement: document.getElementById('pa-mode').value,
    periode_id: document.getElementById('pa-periode').value || null,
    date_paiement: document.getElementById('pa-date').value,
    reference: document.getElementById('pa-ref').value.trim(),
    notes: document.getElementById('pa-notes').value.trim(),
  };
  try {
    if (id) await API.updatePaiement(id, payload);
    else await API.createPaiement(payload);
    showToast('Paiement enregistré', 'success');
    closeModal(); loadPaiements();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deletePaiement(id) {
  if (!confirm('Supprimer ce paiement ?')) return;
  try { await API.deletePaiement(id); showToast('Supprimé', 'success'); loadPaiements(); }
  catch (e) { showToast(e.message, 'error'); }
}
