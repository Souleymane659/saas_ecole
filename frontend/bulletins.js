/* =============================================
   js/pages/bulletins.js
   ============================================= */
let bulletinsData = [];

async function loadBulletins() {
  try {
    const data = await API.getBulletins();
    bulletinsData = data.bulletins || [];
    renderBulletinsPage(bulletinsData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderBulletinsPage(bulletins) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Bulletins</h2><p>${bulletins.length} bulletin(s)</p></div>
      ${Auth.hasRole('admin','directeur','enseignant') ? `<button class="btn-primary" onclick="openBulletinModal()"><i class="fas fa-plus"></i> Nouveau bulletin</button>` : ''}
    </div>
    <div class="card">
      <div class="card-header">
        <div class="filter-bar" style="margin:0;flex:1">
          <select class="filter-select" id="filter-periode" onchange="filterBulletinsByPeriode(this.value)">
            <option value="">Toutes les périodes</option>
          </select>
        </div>
      </div>
      <div id="bulletins-table">
        ${renderBulletinsTable(bulletins)}
      </div>
    </div>
  `;
  loadPeriodesFilter();
}

function renderBulletinsTable(bulletins) {
  if (!bulletins.length) return '<div class="empty-state"><i class="fas fa-file-alt"></i><p>Aucun bulletin</p></div>';
  const rows = bulletins.map(b => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          <div class="user-avatar" style="width:34px;height:34px;font-size:12px;background:var(--primary)">${b.eleve_prenom[0]}${b.eleve_nom[0]}</div>
          <div>
            <div style="font-weight:600">${escapeHTML(b.eleve_prenom)} ${escapeHTML(b.eleve_nom)}</div>
            <div class="text-muted" style="font-size:11px">${escapeHTML(b.matricule)}</div>
          </div>
        </div>
      </td>
      <td>${escapeHTML(b.classe_nom)||'—'}</td>
      <td>${escapeHTML(b.periode_nom)||'—'}</td>
      <td>${b.moyenne_generale ? formatNote(b.moyenne_generale) : '—'}</td>
      <td>${b.rang || '—'}</td>
      <td>${b.valide ? '<span class="badge badge-success">Validé</span>' : '<span class="badge badge-warning">Non validé</span>'}</td>
      <td>
        <button class="btn-icon" onclick="viewBulletin(${b.id})"><i class="fas fa-eye"></i></button>
        ${Auth.hasRole('admin','directeur','enseignant') ? `<button class="btn-icon edit" onclick="editBulletin(${b.id})"><i class="fas fa-edit"></i></button>` : ''}
        ${Auth.hasRole('admin','directeur') && !b.valide ? `<button class="btn-icon success" onclick="validerBulletin(${b.id})" title="Valider"><i class="fas fa-check"></i></button>` : ''}
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deleteBulletin(${b.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Élève','Classe','Période','Moyenne','Rang','Validation','Actions'], rows);
}

async function loadPeriodesFilter() {
  try {
    const data = await API.getPeriodes();
    const sel = document.getElementById('filter-periode');
    if (sel) {
      data.periodes.forEach(p => {
        sel.innerHTML += `<option value="${p.id}">${escapeHTML(p.nom)}</option>`;
      });
    }
  } catch {}
}

function filterBulletinsByPeriode(periodeId) {
  const filtered = periodeId ? bulletinsData.filter(b => String(b.periode_id) === periodeId) : bulletinsData;
  document.getElementById('bulletins-table').innerHTML = renderBulletinsTable(filtered);
}

async function openBulletinModal(bulletin = null) {
  let eleves = [], periodes = [];
  try {
    const [de, dp] = await Promise.all([API.getEleves(), API.getPeriodes()]);
    eleves = de.eleves; periodes = dp.periodes;
  } catch {}
  const isEdit = !!bulletin;
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Élève *</label>
        <select id="bu-eleve">
          <option value="">-- Sélectionner --</option>
          ${eleves.map(e => `<option value="${e.id}" ${bulletin?.eleve_id==e.id?'selected':''}>${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Période *</label>
        <select id="bu-periode">
          <option value="">-- Sélectionner --</option>
          ${periodes.map(p => `<option value="${p.id}" ${bulletin?.periode_id==p.id?'selected':''}>${escapeHTML(p.nom)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Moyenne générale</label><input type="number" id="bu-moyenne" value="${bulletin?.moyenne_generale||''}" step="0.01" min="0" max="20" /></div>
      <div class="form-group"><label>Rang</label><input type="number" id="bu-rang" value="${bulletin?.rang||''}" min="1" /></div>
    </div>
    <div class="form-group"><label>Appréciation</label><textarea id="bu-appreciation">${bulletin?.appreciation||''}</textarea></div>
    <div id="bu-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier le bulletin' : 'Nouveau bulletin', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveBulletin(${bulletin?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editBulletin(id) {
  try { const d = await API.getBulletin(id); openBulletinModal(d.bulletin); }
  catch (e) { showToast(e.message, 'error'); }
}

async function saveBulletin(id) {
  const errBox = document.getElementById('bu-error');
  errBox.style.display = 'none';
  const payload = {
    eleve_id: document.getElementById('bu-eleve').value,
    periode_id: document.getElementById('bu-periode').value,
    moyenne_generale: document.getElementById('bu-moyenne').value,
    rang: document.getElementById('bu-rang').value,
    appreciation: document.getElementById('bu-appreciation').value.trim(),
  };
  try {
    if (id) await API.updateBulletin(id, payload);
    else await API.createBulletin(payload);
    showToast('Bulletin enregistré', 'success');
    closeModal(); loadBulletins();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function viewBulletin(id) {
  try {
    const d = await API.getBulletin(id);
    const b = d.bulletin;
    const body = `
      <div style="margin-bottom:1rem">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:1rem">
          <div class="user-avatar" style="width:56px;height:56px;font-size:18px">${b.eleve_prenom[0]}${b.eleve_nom[0]}</div>
          <div>
            <div style="font-size:18px;font-weight:700">${escapeHTML(b.eleve_prenom)} ${escapeHTML(b.eleve_nom)}</div>
            <div class="text-muted">Matricule : ${escapeHTML(b.matricule)}</div>
          </div>
        </div>
        <table style="width:100%;font-size:13px">
          <tr><td class="text-muted" style="padding:6px 0;width:40%">Classe</td><td>${escapeHTML(b.classe_nom)||'—'}</td></tr>
          <tr><td class="text-muted" style="padding:6px 0">Période</td><td>${escapeHTML(b.periode_nom)||'—'}</td></tr>
          <tr><td class="text-muted" style="padding:6px 0">Moyenne générale</td><td>${b.moyenne_generale ? formatNote(b.moyenne_generale) : '—'}</td></tr>
          <tr><td class="text-muted" style="padding:6px 0">Rang</td><td>${b.rang || '—'}</td></tr>
          <tr><td class="text-muted" style="padding:6px 0">Appréciation</td><td>${escapeHTML(b.appreciation)||'—'}</td></tr>
          <tr><td class="text-muted" style="padding:6px 0">Validation</td><td>${b.valide ? '<span class="badge badge-success">Validé par ' + escapeHTML(b.valide_par_nom) + '</span>' : '<span class="badge badge-warning">Non validé</span>'}</td></tr>
        </table>
      </div>
    `;
    openModal('Bulletin', body, `<button class="btn-secondary" onclick="closeModal()">Fermer</button>`);
  } catch (e) { showToast(e.message, 'error'); }
}

async function validerBulletin(id) {
  if (!confirm('Valider ce bulletin ?')) return;
  try { await API.validerBulletin(id); showToast('Bulletin validé', 'success'); loadBulletins(); }
  catch (e) { showToast(e.message, 'error'); }
}

async function deleteBulletin(id) {
  if (!confirm('Supprimer ce bulletin ?')) return;
  try { await API.deleteBulletin(id); showToast('Supprimé', 'success'); loadBulletins(); }
  catch (e) { showToast(e.message, 'error'); }
}
