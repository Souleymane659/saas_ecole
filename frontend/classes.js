/* =============================================
   js/pages/classes.js
   ============================================= */
let classesData = [];

async function loadClasses() {
  try {
    const data = await API.getClasses();
    classesData = data.classes || [];
    renderClassesPage(classesData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderClassesPage(classes) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Classes</h2><p>${classes.length} classe(s)</p></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openClasseModal()"><i class="fas fa-plus"></i> Nouvelle classe</button>` : ''}
    </div>
    <div class="card">
      <div id="classes-table">
        ${renderClassesTable(classes)}
      </div>
    </div>
  `;
}

function renderClassesTable(classes) {
  if (!classes.length) return '<div class="empty-state"><i class="fas fa-door-open"></i><p>Aucune classe</p></div>';
  const rows = classes.map(c => `
    <tr>
      <td><strong>${escapeHTML(c.nom)}</strong></td>
      <td>${escapeHTML(c.niveau_nom)||'—'}</td>
      <td>${c.capacite || 40}</td>
      <td>${escapeHTML(c.annee_libelle)||'—'}</td>
      <td>
        <button class="btn-icon edit" onclick="editClasse(${c.id})"><i class="fas fa-edit"></i></button>
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deleteClasse(${c.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Nom','Niveau','Capacité','Année scolaire','Actions'], rows);
}

async function openClasseModal(cl = null) {
  let niveaux = [], annees = [];
  try {
    const [dn, da] = await Promise.all([API.getNiveaux(), API.getAnneesScolaires()]);
    niveaux = dn.niveaux || []; annees = da.annees_scolaires || [];
  } catch (err) {
    console.error('Erreur chargement données:', err);
    showToast('Erreur de chargement des données', 'error');
  }
  const isEdit = !!cl;
  const body = `
    <div class="form-group"><label>Nom de la classe *</label><input type="text" id="cl-nom" value="${cl?.nom||''}" placeholder="Ex: 6ème A" /></div>
    <div class="form-row">
      <div class="form-group"><label>Niveau *</label>
        <select id="cl-niveau">
          <option value="">-- Sélectionner --</option>
          ${niveaux.map(n => `<option value="${n.id}" ${cl?.niveau_id==n.id?'selected':''}>${escapeHTML(n.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Capacité</label><input type="number" id="cl-capacite" value="${cl?.capacite||40}" min="1" /></div>
    </div>
    <div class="form-group"><label>Année scolaire *</label>
      <select id="cl-annee">
        ${annees.map(a => `<option value="${a.id}" ${cl?.annee_scolaire_id==a.id?'selected':''}>${escapeHTML(a.libelle)}</option>`).join('')}
      </select>
    </div>
    <div id="cl-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier la classe' : 'Nouvelle classe', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveClasse(${cl?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editClasse(id) {
  try { const d = await API.getClasse(id); openClasseModal(d.classe); }
  catch (e) { showToast(e.message, 'error'); }
}

async function saveClasse(id) {
  const errBox = document.getElementById('cl-error');
  errBox.style.display = 'none';
  const payload = {
    nom: document.getElementById('cl-nom').value.trim(),
    niveau_id: document.getElementById('cl-niveau').value,
    capacite: document.getElementById('cl-capacite').value,
    annee_scolaire_id: document.getElementById('cl-annee').value,
  };
  try {
    if (id) await API.updateClasse(id, payload);
    else await API.createClasse(payload);
    showToast('Classe enregistrée', 'success');
    closeModal(); loadClasses();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deleteClasse(id) {
  if (!confirm('Supprimer cette classe ?')) return;
  try { await API.deleteClasse(id); showToast('Supprimée', 'success'); loadClasses(); }
  catch (e) { showToast(e.message, 'error'); }
}