/* =============================================
   js/pages/enseignant_matiere.js
   ============================================= */
let enseignantMatiereData = [];

async function loadEnseignantMatiere() {
  try {
    const data = await API.getEnseignantMatiere();
    enseignantMatiereData = data.enseignant_matiere || [];
    renderEnseignantMatierePage(enseignantMatiereData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderEnseignantMatierePage(affectations) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Affectations Enseignant-Matière</h2><p>${affectations.length} affectation(s)</p></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openAffectationModal()"><i class="fas fa-plus"></i> Nouvelle affectation</button>` : ''}
    </div>
    <div class="card">
      <div class="card-header">
        <div class="filter-bar" style="margin:0;flex:1">
          <select class="filter-select" id="filter-classe" onchange="filterAffectationsByClasse(this.value)">
            <option value="">Toutes les classes</option>
          </select>
        </div>
      </div>
      <div id="affectations-table">
        ${renderAffectationsTable(affectations)}
      </div>
    </div>
  `;
  loadClassesFilter();
}

function renderAffectationsTable(affectations) {
  if (!affectations.length) return '<div class="empty-state"><i class="fas fa-link"></i><p>Aucune affectation</p></div>';
  const rows = affectations.map(a => `
    <tr>
      <td><strong>${escapeHTML(a.classe_nom)}</strong></td>
      <td>${escapeHTML(a.matiere_nom)} <small class="text-muted">(${escapeHTML(a.matiere_code)})</small></td>
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          <div class="user-avatar" style="width:30px;height:30px;font-size:11px;background:var(--secondary)">${a.enseignant_prenom[0]}${a.enseignant_nom[0]}</div>
          <div>${escapeHTML(a.enseignant_prenom)} ${escapeHTML(a.enseignant_nom)}</div>
        </div>
      </td>
      <td>${escapeHTML(a.annee_libelle)||'—'}</td>
      <td>
        ${Auth.hasRole('admin','directeur') ? `<button class="btn-icon delete" onclick="deleteAffectation(${a.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Classe','Matière','Enseignant','Année scolaire','Actions'], rows);
}

async function loadClassesFilter() {
  try {
    const data = await API.getClasses();
    const sel = document.getElementById('filter-classe');
    if (sel) {
      data.classes.forEach(c => {
        sel.innerHTML += `<option value="${c.id}">${escapeHTML(c.nom)}</option>`;
      });
    }
  } catch {}
}

function filterAffectationsByClasse(classeId) {
  const filtered = classeId ? enseignantMatiereData.filter(a => String(a.classe_id) === classeId) : enseignantMatiereData;
  document.getElementById('affectations-table').innerHTML = renderAffectationsTable(filtered);
}

async function openAffectationModal() {
  let classes = [], matieres = [], enseignants = [], annees = [];
  try {
    const [dc, dm, de, da] = await Promise.all([API.getClasses(), API.getMatieres(), API.getEnseignants(), API.getAnneesScolaires()]);
    classes = dc.classes; matieres = dm.matieres; enseignants = de.enseignants; annees = da.annees_scolaires;
  } catch {}
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Classe *</label>
        <select id="em-classe">
          <option value="">-- Sélectionner --</option>
          ${classes.map(c => `<option value="${c.id}">${escapeHTML(c.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Matière *</label>
        <select id="em-matiere">
          <option value="">-- Sélectionner --</option>
          ${matieres.map(m => `<option value="${m.id}">${escapeHTML(m.nom)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Enseignant *</label>
        <select id="em-enseignant">
          <option value="">-- Sélectionner --</option>
          ${enseignants.map(e => `<option value="${e.id}">${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Année scolaire *</label>
        <select id="em-annee">
          ${annees.map(a => `<option value="${a.id}">${escapeHTML(a.libelle)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div id="em-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal('Nouvelle affectation', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveAffectation()"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function saveAffectation() {
  const errBox = document.getElementById('em-error');
  errBox.style.display = 'none';
  const payload = {
    classe_id: document.getElementById('em-classe').value,
    matiere_id: document.getElementById('em-matiere').value,
    enseignant_id: document.getElementById('em-enseignant').value,
    annee_scolaire_id: document.getElementById('em-annee').value,
  };
  try {
    await API.createEnseignantMatiere(payload);
    showToast('Affectation créée', 'success');
    closeModal(); loadEnseignantMatiere();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deleteAffectation(id) {
  if (!confirm('Supprimer cette affectation ?')) return;
  try { await API.deleteEnseignantMatiere(id); showToast('Supprimée', 'success'); loadEnseignantMatiere(); }
  catch (e) { showToast(e.message, 'error'); }
}
