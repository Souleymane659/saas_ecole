/* =============================================
   js/pages/enseignants.js
   ============================================= */
let enseignantsData = [];

async function loadEnseignants() {
  try {
    const data = await API.getEnseignants();
    enseignantsData = data.enseignants || [];
    renderEnseignantsPage(enseignantsData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderEnseignantsPage(enseignants) {
  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Enseignants</h2><p>${enseignants.length} enseignant(s)</p></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openEnseignantModal()"><i class="fas fa-plus"></i> Nouvel enseignant</button>` : ''}
    </div>
    <div class="card">
      <div class="card-header">
        <div class="filter-bar" style="margin:0;flex:1">
          <div class="search-input">
            <i class="fas fa-search"></i>
            <input type="text" placeholder="Rechercher..." oninput="filterEnseignants(this.value)" />
          </div>
        </div>
      </div>
      <div id="enseignants-table">
        ${renderEnseignantsTable(enseignants)}
      </div>
    </div>
  `;
}

function renderEnseignantsTable(list) {
  if (!list.length) return '<div class="empty-state"><i class="fas fa-chalkboard-teacher"></i><p>Aucun enseignant</p></div>';
  const rows = list.map(e => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          <div class="user-avatar" style="width:34px;height:34px;font-size:12px;background:var(--secondary)">${e.prenom[0]}${e.nom[0]}</div>
          <div>
            <div style="font-weight:600">${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</div>
            <div class="text-muted" style="font-size:11px">${escapeHTML(e.email)}</div>
          </div>
        </div>
      </td>
      <td>${escapeHTML(e.matricule)}</td>
      <td>${escapeHTML(e.specialite)||'—'}</td>
      <td>${formatDate(e.date_embauche)}</td>
      <td>${e.actif ? '<span class="badge badge-success">Actif</span>' : '<span class="badge badge-danger">Inactif</span>'}</td>
      <td>
        <button class="btn-icon edit" onclick="editEnseignant(${e.id})"><i class="fas fa-edit"></i></button>
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deleteEnseignant(${e.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Enseignant','Matricule','Spécialité','Embauche','Statut','Actions'], rows);
}

function filterEnseignants(q) {
  const f = enseignantsData.filter(e => `${e.prenom} ${e.nom} ${e.email}`.toLowerCase().includes(q.toLowerCase()));
  document.getElementById('enseignants-table').innerHTML = renderEnseignantsTable(f);
}

function openEnseignantModal(ens = null) {
  const isEdit = !!ens;
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Prénom *</label><input type="text" id="ef-prenom" value="${ens?.prenom||''}" /></div>
      <div class="form-group"><label>Nom *</label><input type="text" id="ef-nom" value="${ens?.nom||''}" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Email *</label><input type="email" id="ef-email" value="${ens?.email||''}" /></div>
      <div class="form-group"><label>Téléphone</label><input type="text" id="ef-telephone" value="${ens?.telephone||''}" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Spécialité</label><input type="text" id="ef-specialite" value="${ens?.specialite||''}" /></div>
      <div class="form-group"><label>Date d'embauche</label><input type="date" id="ef-embauche" value="${ens?.date_embauche?.split('T')[0]||''}" /></div>
    </div>
    ${!isEdit ? `<div class="form-group"><label>Mot de passe *</label><input type="password" id="ef-mdp" /></div>` : ''}
    <div id="ef-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier enseignant' : 'Ajouter un enseignant', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveEnseignant(${ens?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editEnseignant(id) {
  try {
    const d = await API.getEnseignant(id);
    openEnseignantModal(d.enseignant);
  } catch (e) { showToast(e.message, 'error'); }
}

async function saveEnseignant(id) {
  const errBox = document.getElementById('ef-error');
  errBox.style.display = 'none';
  const payload = {
    prenom: document.getElementById('ef-prenom').value.trim(),
    nom: document.getElementById('ef-nom').value.trim(),
    email: document.getElementById('ef-email').value.trim(),
    telephone: document.getElementById('ef-telephone').value.trim(),
    specialite: document.getElementById('ef-specialite').value.trim(),
    date_embauche: document.getElementById('ef-embauche').value,
  };
  if (!id) payload.mot_de_passe = document.getElementById('ef-mdp').value;
  try {
    if (id) await API.updateEnseignant(id, payload);
    else await API.createEnseignant(payload);
    showToast('Enseignant enregistré', 'success');
    closeModal(); loadEnseignants();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deleteEnseignant(id) {
  if (!confirm('Supprimer cet enseignant ?')) return;
  try { await API.deleteEnseignant(id); showToast('Supprimé', 'success'); loadEnseignants(); }
  catch (e) { showToast(e.message, 'error'); }
}

/* =============================================
   js/pages/classes.js
   ============================================= */
async function loadClasses() {
  try {
    const data = await API.getClasses();
    const classes = data.classes || [];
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
  } catch (err) { document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`; }
}

function renderClassesTable(classes) {
  if (!classes.length) return '<div class="empty-state"><i class="fas fa-door-open"></i><p>Aucune classe</p></div>';
  const rows = classes.map(c => `
    <tr>
      <td><strong>${escapeHTML(c.nom)}</strong></td>
      <td>${escapeHTML(c.niveau_nom)||'—'}</td>
      <td>${c.nb_eleves || 0} / ${c.capacite || 40}</td>
      <td>${escapeHTML(c.annee_libelle)||'—'}</td>
      <td>
        <button class="btn-icon edit" onclick="editClasse(${c.id})"><i class="fas fa-edit"></i></button>
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deleteClasse(${c.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Nom','Niveau','Effectif','Année scolaire','Actions'], rows);
}

async function openClasseModal(cl = null) {
  let niveaux = [], annees = [];
  try {
    const [dn, da] = await Promise.all([API.getNiveaux(), API.get('/annees-scolaires')]);
    niveaux = dn.niveaux; annees = da.annees;
  } catch {}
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

/* =============================================
   js/pages/matieres.js
   ============================================= */
async function loadMatieres() {
  try {
    const data = await API.getMatieres();
    const matieres = data.matieres || [];
    document.getElementById('page-content').innerHTML = `
      <div class="page-header">
        <div><h2>Matières</h2><p>${matieres.length} matière(s)</p></div>
        ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openMatiereModal()"><i class="fas fa-plus"></i> Nouvelle matière</button>` : ''}
      </div>
      <div class="card">
        ${renderMatieresTable(matieres)}
      </div>
    `;
  } catch (err) { document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`; }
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