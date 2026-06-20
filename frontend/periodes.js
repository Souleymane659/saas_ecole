/* =============================================
   js/pages/periodes.js
   ============================================= */
let periodesData = [];

async function loadPeriodes() {
  try {
    const data = await API.getPeriodes();
    periodesData = data.periodes || [];
    renderPeriodesPage(periodesData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderPeriodesPage(periodes) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Périodes</h2><p>${periodes.length} période(s)</p></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openPeriodeModal()"><i class="fas fa-plus"></i> Nouvelle période</button>` : ''}
    </div>
    <div class="card">
      <div id="periodes-table">
        ${renderPeriodesTable(periodes)}
      </div>
    </div>
  `;
}

function renderPeriodesTable(periodes) {
  if (!periodes.length) return '<div class="empty-state"><i class="fas fa-calendar"></i><p>Aucune période</p></div>';
  const rows = periodes.map(p => `
    <tr>
      <td><strong>${escapeHTML(p.nom)}</strong></td>
      <td><span class="badge badge-info">${p.type}</span></td>
      <td>${p.numero}</td>
      <td>${escapeHTML(p.annee_scolaire_libelle)||'—'}</td>
      <td>${formatDate(p.date_debut)}</td>
      <td>${formatDate(p.date_fin)}</td>
      <td>
        <button class="btn-icon edit" onclick="editPeriode(${p.id})"><i class="fas fa-edit"></i></button>
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deletePeriode(${p.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Nom','Type','Numéro','Année scolaire','Date début','Date fin','Actions'], rows);
}

async function openPeriodeModal(periode = null) {
  let annees = [];
  try {
    const da = await API.getAnneesScolaires();
    annees = da.annees_scolaires;
  } catch {}
  const isEdit = !!periode;
  const body = `
    <div class="form-group"><label>Nom *</label><input type="text" id="pe-nom" value="${periode?.nom||''}" placeholder="Ex: 1er Trimestre" /></div>
    <div class="form-row">
      <div class="form-group"><label>Type *</label>
        <select id="pe-type">
          <option value="trimestre" ${periode?.type=='trimestre'?'selected':''}>Trimestre</option>
          <option value="semestre" ${periode?.type=='semestre'?'selected':''}>Semestre</option>
        </select>
      </div>
      <div class="form-group"><label>Numéro *</label><input type="number" id="pe-numero" value="${periode?.numero||''}" min="1" /></div>
    </div>
    <div class="form-group"><label>Année scolaire *</label>
      <select id="pe-annee">
        <option value="">-- Sélectionner --</option>
        ${annees.map(a => `<option value="${a.id}" ${periode?.annee_scolaire_id==a.id?'selected':''}>${escapeHTML(a.libelle)}</option>`).join('')}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Date début</label><input type="date" id="pe-debut" value="${periode?.date_debut?.split('T')[0]||''}" /></div>
      <div class="form-group"><label>Date fin</label><input type="date" id="pe-fin" value="${periode?.date_fin?.split('T')[0]||''}" /></div>
    </div>
    <div id="pe-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier la période' : 'Nouvelle période', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="savePeriode(${periode?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editPeriode(id) {
  try { const d = await API.getPeriode(id); openPeriodeModal(d.periode); }
  catch (e) { showToast(e.message, 'error'); }
}

async function savePeriode(id) {
  const errBox = document.getElementById('pe-error');
  errBox.style.display = 'none';
  const payload = {
    nom: document.getElementById('pe-nom').value.trim(),
    type: document.getElementById('pe-type').value,
    numero: document.getElementById('pe-numero').value,
    annee_scolaire_id: document.getElementById('pe-annee').value,
    date_debut: document.getElementById('pe-debut').value,
    date_fin: document.getElementById('pe-fin').value,
  };
  try {
    if (id) await API.updatePeriode(id, payload);
    else await API.createPeriode(payload);
    showToast('Période enregistrée', 'success');
    closeModal(); loadPeriodes();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deletePeriode(id) {
  if (!confirm('Supprimer cette période ?')) return;
  try { await API.deletePeriode(id); showToast('Supprimée', 'success'); loadPeriodes(); }
  catch (e) { showToast(e.message, 'error'); }
}
