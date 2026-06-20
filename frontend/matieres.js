/* =============================================
   js/pages/matieres.js
   ============================================= */
let matieresData = [];

async function loadMatieres() {
  try {
    const data = await API.getMatieres();
    matieresData = data.matieres || [];
    renderMatieresPage(matieresData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderMatieresPage(matieres) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Matières</h2><p>${matieres.length} matière(s)</p></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openMatiereModal()"><i class="fas fa-plus"></i> Nouvelle matière</button>` : ''}
    </div>
    <div class="card">
      <div id="matieres-table">
        ${renderMatieresTable(matieres)}
      </div>
    </div>
  `;
}

function renderMatieresTable(matieres) {
  if (!matieres.length) return '<div class="empty-state"><i class="fas fa-book"></i><p>Aucune matière</p></div>';
  const rows = matieres.map(m => `
    <tr>
      <td><strong>${escapeHTML(m.nom)}</strong></td>
      <td><code>${escapeHTML(m.code)}</code></td>
      <td>Coeff. ${m.coefficient}</td>
      <td>${escapeHTML(m.description)||'—'}</td>
      <td>
        <button class="btn-icon edit" onclick="editMatiere(${m.id})"><i class="fas fa-edit"></i></button>
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deleteMatiere(${m.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Nom','Code','Coefficient','Description','Actions'], rows);
}

function openMatiereModal(mat = null) {
  const isEdit = !!mat;
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Nom *</label><input type="text" id="mat-nom" value="${mat?.nom||''}" /></div>
      <div class="form-group"><label>Code *</label><input type="text" id="mat-code" value="${mat?.code||''}" placeholder="Ex: MATH" /></div>
    </div>
    <div class="form-group"><label>Coefficient</label><input type="number" id="mat-coef" value="${mat?.coefficient||1}" step="0.5" min="0.5" /></div>
    <div class="form-group"><label>Description</label><textarea id="mat-desc">${mat?.description||''}</textarea></div>
    <div id="mat-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier la matière' : 'Nouvelle matière', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveMatiere(${mat?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editMatiere(id) {
  try { const d = await API.getMatiere(id); openMatiereModal(d.matiere); }
  catch (e) { showToast(e.message, 'error'); }
}

async function saveMatiere(id) {
  const errBox = document.getElementById('mat-error');
  errBox.style.display = 'none';
  const payload = {
    nom: document.getElementById('mat-nom').value.trim(),
    code: document.getElementById('mat-code').value.trim().toUpperCase(),
    coefficient: document.getElementById('mat-coef').value,
    description: document.getElementById('mat-desc').value.trim(),
  };
  try {
    if (id) await API.updateMatiere(id, payload);
    else await API.createMatiere(payload);
    showToast('Matière enregistrée', 'success');
    closeModal(); loadMatieres();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deleteMatiere(id) {
  if (!confirm('Supprimer cette matière ?')) return;
  try { await API.deleteMatiere(id); showToast('Supprimée', 'success'); loadMatieres(); }
  catch (e) { showToast(e.message, 'error'); }
}