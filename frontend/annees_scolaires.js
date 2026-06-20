/* =============================================
   js/pages/annees_scolaires.js
   ============================================= */
let anneesData = [];

async function loadAnneesScolaires() {
  try {
    const data = await API.getAnneesScolaires();
    anneesData = data.annees_scolaires || [];
    renderAnneesPage(anneesData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderAnneesPage(annees) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Années Scolaires</h2><p>${annees.length} année(s)</p></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openAnneeModal()"><i class="fas fa-plus"></i> Nouvelle année</button>` : ''}
    </div>
    <div class="card">
      <div id="annees-table">
        ${renderAnneesTable(annees)}
      </div>
    </div>
  `;
}

function renderAnneesTable(annees) {
  if (!annees.length) return '<div class="empty-state"><i class="fas fa-calendar-alt"></i><p>Aucune année scolaire</p></div>';
  const rows = annees.map(a => `
    <tr>
      <td><strong>${escapeHTML(a.libelle)}</strong></td>
      <td>${formatDate(a.date_debut)}</td>
      <td>${formatDate(a.date_fin)}</td>
      <td>${a.active ? '<span class="badge badge-success">Active</span>' : '<span class="badge badge-secondary">Inactive</span>'}</td>
      <td>
        <button class="btn-icon edit" onclick="editAnnee(${a.id})"><i class="fas fa-edit"></i></button>
        ${!a.active && Auth.hasRole('admin','directeur') ? `<button class="btn-icon success" onclick="activateAnnee(${a.id})" title="Activer"><i class="fas fa-check"></i></button>` : ''}
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deleteAnnee(${a.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Libellé','Date début','Date fin','Statut','Actions'], rows);
}

async function openAnneeModal(annee = null) {
  const isEdit = !!annee;
  const body = `
    <div class="form-group"><label>Libellé *</label><input type="text" id="an-libelle" value="${annee?.libelle||''}" placeholder="Ex: 2024-2025" /></div>
    <div class="form-row">
      <div class="form-group"><label>Date début *</label><input type="date" id="an-debut" value="${annee?.date_debut?.split('T')[0]||''}" /></div>
      <div class="form-group"><label>Date fin *</label><input type="date" id="an-fin" value="${annee?.date_fin?.split('T')[0]||''}" /></div>
    </div>
    <div class="form-group">
      <label><input type="checkbox" id="an-active" ${annee?.active?'checked':''} /> Activer cette année</label>
    </div>
    <div id="an-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier l\'année scolaire' : 'Nouvelle année scolaire', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveAnnee(${annee?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editAnnee(id) {
  try { const d = await API.getAnneeScolaire(id); openAnneeModal(d.annee_scolaire); }
  catch (e) { showToast(e.message, 'error'); }
}

async function saveAnnee(id) {
  const errBox = document.getElementById('an-error');
  errBox.style.display = 'none';
  const payload = {
    libelle: document.getElementById('an-libelle').value.trim(),
    date_debut: document.getElementById('an-debut').value,
    date_fin: document.getElementById('an-fin').value,
    active: document.getElementById('an-active').checked ? 1 : 0,
  };
  try {
    if (id) await API.updateAnneeScolaire(id, payload);
    else await API.createAnneeScolaire(payload);
    showToast('Année scolaire enregistrée', 'success');
    closeModal(); loadAnneesScolaires();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function activateAnnee(id) {
  if (!confirm('Activer cette année scolaire ? Cela désactivera les autres années.')) return;
  try { await API.activateAnneeScolaire(id); showToast('Année activée', 'success'); loadAnneesScolaires(); }
  catch (e) { showToast(e.message, 'error'); }
}

async function deleteAnnee(id) {
  if (!confirm('Supprimer cette année scolaire ?')) return;
  try { await API.deleteAnneeScolaire(id); showToast('Supprimée', 'success'); loadAnneesScolaires(); }
  catch (e) { showToast(e.message, 'error'); }
}
