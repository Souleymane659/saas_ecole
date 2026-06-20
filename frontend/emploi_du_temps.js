/* =============================================
   js/pages/emploi_du_temps.js
   ============================================= */
let emploiData = [];
let selectedClasse = null;

async function loadEmploiDuTemps() {
  try {
    const data = await API.getEmploi();
    emploiData = data.emploi_du_temps || [];
    renderEmploiPage(emploiData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

async function renderEmploiPage(emploi) {
  let classes = [], annees = [];
  try {
    const [dc, da] = await Promise.all([API.getClasses(), API.getAnneesScolaires()]);
    classes = dc.classes; annees = da.annees_scolaires;
  } catch {}

  document.getElementById('page-content').innerHTML = `
    <div class="page-header">
      <div><h2>Emploi du Temps</h2><p>${emploi.length} créneau(x)</p></div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openEmploiModal()"><i class="fas fa-plus"></i> Nouveau créneau</button>` : ''}
    </div>
    <div class="card">
      <div class="card-header">
        <div class="filter-bar" style="margin:0;flex:1">
          <select class="filter-select" id="filter-classe" onchange="filterEmploiByClasse(this.value)">
            <option value="">Toutes les classes</option>
            ${classes.map(c => `<option value="${c.id}">${escapeHTML(c.nom)}</option>`).join('')}
          </select>
          <select class="filter-select" id="filter-annee" onchange="filterEmploiByAnnee(this.value)">
            <option value="">Toutes les années</option>
            ${annees.map(a => `<option value="${a.id}">${escapeHTML(a.libelle)}</option>`).join('')}
          </select>
          <button class="btn-secondary" onclick="toggleView()"><i class="fas fa-th"></i> Vue grille</button>
        </div>
      </div>
      <div id="emploi-table">
        ${renderEmploiTable(emploi)}
      </div>
      <div id="emploi-grid" style="display:none">
        ${renderEmploiGrid(emploi)}
      </div>
    </div>
  `;
}

function renderEmploiTable(emploi) {
  if (!emploi.length) return '<div class="empty-state"><i class="fas fa-calendar-alt"></i><p>Aucun créneau</p></div>';
  const rows = emploi.map(e => `
    <tr>
      <td><span class="badge badge-info">${e.jour}</span></td>
      <td>${e.heure_debut} - ${e.heure_fin}</td>
      <td><strong>${escapeHTML(e.classe_nom)}</strong></td>
      <td>${escapeHTML(e.matiere_nom)}</td>
      <td>${escapeHTML(e.enseignant_prenom)} ${escapeHTML(e.enseignant_nom)}</td>
      <td>${escapeHTML(e.salle)||'—'}</td>
      <td>
        <button class="btn-icon edit" onclick="editEmploi(${e.id})"><i class="fas fa-edit"></i></button>
        ${Auth.hasRole('admin','directeur') ? `<button class="btn-icon delete" onclick="deleteEmploi(${e.id})"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Jour','Heures','Classe','Matière','Enseignant','Salle','Actions'], rows);
}

function filterEmploiByClasse(classeId) {
  selectedClasse = classeId;
  const filtered = classeId ? emploiData.filter(e => String(e.classe_id) === classeId) : emploiData;
  const tableVisible = document.getElementById('emploi-table').style.display !== 'none';
  if (tableVisible) {
    document.getElementById('emploi-table').innerHTML = renderEmploiTable(filtered);
  } else {
    document.getElementById('emploi-grid').innerHTML = renderEmploiGrid(filtered);
  }
}

function filterEmploiByAnnee(anneeId) {
  const filtered = anneeId ? emploiData.filter(e => String(e.annee_scolaire_id) === anneeId) : emploiData;
  const tableVisible = document.getElementById('emploi-table').style.display !== 'none';
  if (tableVisible) {
    document.getElementById('emploi-table').innerHTML = renderEmploiTable(filtered);
  } else {
    document.getElementById('emploi-grid').innerHTML = renderEmploiGrid(filtered);
  }
}

function toggleView() {
  const table = document.getElementById('emploi-table');
  const grid = document.getElementById('emploi-grid');
  const classeId = document.getElementById('filter-classe').value;
  const anneeId = document.getElementById('filter-annee').value;
  const filtered = emploiData.filter(e => {
    const matchClasse = !classeId || String(e.classe_id) === classeId;
    const matchAnnee = !anneeId || String(e.annee_scolaire_id) === anneeId;
    return matchClasse && matchAnnee;
  });

  if (table.style.display !== 'none') {
    table.style.display = 'none';
    grid.style.display = 'block';
    grid.innerHTML = renderEmploiGrid(filtered);
  } else {
    table.style.display = 'block';
    grid.style.display = 'none';
    table.innerHTML = renderEmploiTable(filtered);
  }
}

function renderEmploiGrid(emploi) {
  if (!emploi.length) return '<div class="empty-state"><i class="fas fa-calendar-alt"></i><p>Aucun créneau</p></div>';

  const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const heures = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

  let html = '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;min-width:800px">';
  html += '<thead><tr><th style="border:1px solid #ddd;padding:8px;background:#f5f5f5">Heure</th>';
  jours.forEach(j => html += `<th style="border:1px solid #ddd;padding:8px;background:#f5f5f5">${j}</th>`);
  html += '</tr></thead><tbody>';

  heures.forEach(heure => {
    html += `<tr><td style="border:1px solid #ddd;padding:8px;background:#f9f9f9;font-weight:600">${heure}</td>`;
    jours.forEach(jour => {
      const creneaux = emploi.filter(e => e.jour === jour && e.heure_debut <= heure && e.heure_fin > heure);
      if (creneaux.length > 0) {
        html += `<td style="border:1px solid #ddd;padding:4px;vertical-align:top">`;
        creneaux.forEach(c => {
          html += `<div style="background:var(--primary);color:white;padding:4px;margin-bottom:2px;border-radius:4px;font-size:11px;cursor:pointer" onclick="editEmploi(${c.id})">`;
          html += `<strong>${escapeHTML(c.matiere_nom)}</strong><br/>`;
          html += `${escapeHTML(c.enseignant_prenom)} ${escapeHTML(c.enseignant_nom)}<br/>`;
          html += `${c.heure_debut}-${c.heure_fin}<br/>`;
          html += `${escapeHTML(c.salle)||'—'}`;
          html += `</div>`;
        });
        html += `</td>`;
      } else {
        html += `<td style="border:1px solid #ddd;padding:8px;background:#fafafa" onclick="openEmploiModalForSlot('${jour}', '${heure}')"></td>`;
      }
    });
    html += '</tr>';
  });

  html += '</tbody></table></div>';
  return html;
}

async function openEmploiModalForSlot(jour, heure) {
  const classeId = document.getElementById('filter-classe').value;
  const anneeId = document.getElementById('filter-annee').value;
  if (!classeId) {
    showToast('Veuillez sélectionner une classe', 'warning');
    return;
  }
  let classes = [], matieres = [], enseignants = [], annees = [];
  try {
    const [dc, dm, de, da] = await Promise.all([API.getClasses(), API.getMatieres(), API.getEnseignants(), API.getAnneesScolaires()]);
    classes = dc.classes; matieres = dm.matieres; enseignants = de.enseignants; annees = da.annees_scolaires;
  } catch {}

  const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

  const body = `
    <div class="form-row">
      <div class="form-group"><label>Classe *</label>
        <select id="ed-classe">
          <option value="">-- Sélectionner --</option>
          ${classes.map(c => `<option value="${c.id}" ${c.id==classeId?'selected':''}>${escapeHTML(c.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Matière *</label>
        <select id="ed-matiere">
          <option value="">-- Sélectionner --</option>
          ${matieres.map(m => `<option value="${m.id}">${escapeHTML(m.nom)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Enseignant *</label>
        <select id="ed-enseignant">
          <option value="">-- Sélectionner --</option>
          ${enseignants.map(e => `<option value="${e.id}">${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Jour *</label>
        <select id="ed-jour">
          ${jours.map(j => `<option value="${j}" ${j==jour?'selected':''}>${j}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Heure début *</label><input type="time" id="ed-debut" value="${heure}" /></div>
      <div class="form-group"><label>Heure fin *</label><input type="time" id="ed-fin" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Salle</label><input type="text" id="ed-salle" /></div>
      <div class="form-group"><label>Année scolaire *</label>
        <select id="ed-annee">
          ${annees.map(a => `<option value="${a.id}" ${a.id==anneeId?'selected':''}>${escapeHTML(a.libelle)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div id="ed-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal('Nouveau créneau', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveEmploi(null)"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function openEmploiModal(emploi = null) {
  let classes = [], matieres = [], enseignants = [], annees = [];
  try {
    const [dc, dm, de, da] = await Promise.all([API.getClasses(), API.getMatieres(), API.getEnseignants(), API.getAnneesScolaires()]);
    classes = dc.classes; matieres = dm.matieres; enseignants = de.enseignants; annees = da.annees_scolaires;
  } catch {}
  const isEdit = !!emploi;
  const body = `
    <div class="form-row">
      <div class="form-group"><label>Classe *</label>
        <select id="ed-classe">
          <option value="">-- Sélectionner --</option>
          ${classes.map(c => `<option value="${c.id}" ${emploi?.classe_id==c.id?'selected':''}>${escapeHTML(c.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Matière *</label>
        <select id="ed-matiere">
          <option value="">-- Sélectionner --</option>
          ${matieres.map(m => `<option value="${m.id}" ${emploi?.matiere_id==m.id?'selected':''}>${escapeHTML(m.nom)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Enseignant *</label>
        <select id="ed-enseignant">
          <option value="">-- Sélectionner --</option>
          ${enseignants.map(e => `<option value="${e.id}" ${emploi?.enseignant_id==e.id?'selected':''}>${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Jour *</label>
        <select id="ed-jour">
          <option value="Lundi" ${emploi?.jour=='Lundi'?'selected':''}>Lundi</option>
          <option value="Mardi" ${emploi?.jour=='Mardi'?'selected':''}>Mardi</option>
          <option value="Mercredi" ${emploi?.jour=='Mercredi'?'selected':''}>Mercredi</option>
          <option value="Jeudi" ${emploi?.jour=='Jeudi'?'selected':''}>Jeudi</option>
          <option value="Vendredi" ${emploi?.jour=='Vendredi'?'selected':''}>Vendredi</option>
          <option value="Samedi" ${emploi?.jour=='Samedi'?'selected':''}>Samedi</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Heure début *</label><input type="time" id="ed-debut" value="${emploi?.heure_debut||''}" /></div>
      <div class="form-group"><label>Heure fin *</label><input type="time" id="ed-fin" value="${emploi?.heure_fin||''}" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Salle</label><input type="text" id="ed-salle" value="${emploi?.salle||''}" /></div>
      <div class="form-group"><label>Année scolaire *</label>
        <select id="ed-annee">
          ${annees.map(a => `<option value="${a.id}" ${emploi?.annee_scolaire_id==a.id?'selected':''}>${escapeHTML(a.libelle)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div id="ed-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier le créneau' : 'Nouveau créneau', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveEmploi(${emploi?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editEmploi(id) {
  try { const d = await API.getEmploi(`/${id}`); openEmploiModal(d.creneau); }
  catch (e) { showToast(e.message, 'error'); }
}

async function saveEmploi(id) {
  const errBox = document.getElementById('ed-error');
  errBox.style.display = 'none';
  const payload = {
    classe_id: document.getElementById('ed-classe').value,
    matiere_id: document.getElementById('ed-matiere').value,
    enseignant_id: document.getElementById('ed-enseignant').value,
    jour: document.getElementById('ed-jour').value,
    heure_debut: document.getElementById('ed-debut').value,
    heure_fin: document.getElementById('ed-fin').value,
    salle: document.getElementById('ed-salle').value.trim(),
    annee_scolaire_id: document.getElementById('ed-annee').value,
  };
  try {
    if (id) await API.updateEmploi(id, payload);
    else await API.createEmploi(payload);
    showToast('Créneau enregistré', 'success');
    closeModal(); loadEmploiDuTemps();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deleteEmploi(id) {
  if (!confirm('Supprimer ce créneau ?')) return;
  try { await API.deleteEmploi(id); showToast('Supprimé', 'success'); loadEmploiDuTemps(); }
  catch (e) { showToast(e.message, 'error'); }
}
