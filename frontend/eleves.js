/* =============================================
   js/pages/eleves.js — Gestion des Élèves
   ============================================= */

let elevesData = [];

async function loadEleves(params = {}) {
  try {
    const query = params.search ? `?search=${encodeURIComponent(params.search)}` : '';
    const data = await API.getEleves(query);
    elevesData = data.eleves || [];
    renderElevesPage(elevesData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderElevesPage(eleves) {
  const html = `
    <div class="page-header">
      <div>
        <h2>Élèves</h2>
        <p>${eleves.length} élève(s) trouvé(s)</p>
      </div>
      ${Auth.hasRole('admin','directeur') ? `<button class="btn-primary" onclick="openEleveModal()"><i class="fas fa-plus"></i> Nouvel élève</button>` : ''}
    </div>

    <div class="card">
      <div class="card-header">
        <div class="filter-bar" style="margin:0;flex:1">
          <div class="search-input">
            <i class="fas fa-search"></i>
            <input type="text" id="search-eleve" placeholder="Rechercher par nom, matricule..." oninput="filterEleves(this.value)" />
          </div>
          <select class="filter-select" id="filter-classe" onchange="filterElevesByClasse(this.value)">
            <option value="">Toutes les classes</option>
          </select>
          <select class="filter-select" id="filter-statut" onchange="filterElevesByStatut(this.value)">
            <option value="">Tous statuts</option>
            <option value="actif">Actif</option>
            <option value="diplome">Diplômé</option>
            <option value="exclu">Exclu</option>
          </select>
        </div>
      </div>
      <div id="eleves-table-container">
        ${renderElevesTable(eleves)}
      </div>
    </div>
  `;
  document.getElementById('page-content').innerHTML = html;
  loadClassesFilter();
}

function renderElevesTable(eleves) {
  if (!eleves.length) {
    return '<div class="empty-state"><i class="fas fa-user-graduate"></i><p>Aucun élève trouvé</p></div>';
  }
  const rows = eleves.map(e => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          ${e.photo ? `<img src="${e.photo}" style="width:34px;height:34px;border-radius:50%;object-fit:cover" />` : `<div class="user-avatar" style="width:34px;height:34px;font-size:12px;background:var(--primary)">${(e.prenom||'?')[0]}${(e.nom||'?')[0]}</div>`}
          <div>
            <div style="font-weight:600">${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</div>
            <div class="text-muted" style="font-size:11px">${escapeHTML(e.matricule)}</div>
          </div>
        </div>
      </td>
      <td>${escapeHTML(e.classe_nom) || '—'}</td>
      <td>${formatDate(e.date_naissance)}</td>
      <td><span class="badge badge-${e.sexe === 'M' ? 'info' : 'purple'}">${e.sexe === 'M' ? 'Garçon' : 'Fille'}</span></td>
      <td>${badgeStatut(e.statut)}</td>
      <td>
        <button class="btn-icon edit" onclick="editEleve(${e.id})" title="Modifier"><i class="fas fa-edit"></i></button>
        <button class="btn-icon" onclick="viewEleve(${e.id})" title="Voir le dossier"><i class="fas fa-eye"></i></button>
        ${Auth.hasRole('admin') ? `<button class="btn-icon delete" onclick="deleteEleve(${e.id})" title="Supprimer"><i class="fas fa-trash"></i></button>` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Élève','Classe','Naissance','Sexe','Statut','Actions'], rows, 'Aucun élève');
}

async function loadClassesFilter() {
  try {
    const data = await API.getClasses();
    const sel = document.getElementById('filter-classe');
    if (sel && data.classes) {
      sel.innerHTML = '<option value="">Toutes les classes</option>';
      data.classes.forEach(c => {
        sel.innerHTML += `<option value="${c.id}">${escapeHTML(c.nom)}</option>`;
      });
    }
  } catch (err) {
    console.error('Erreur chargement filtre classes:', err);
  }
}

function filterEleves(q) {
  const filtered = elevesData.filter(e =>
    `${e.prenom} ${e.nom} ${e.matricule}`.toLowerCase().includes(q.toLowerCase())
  );
  document.getElementById('eleves-table-container').innerHTML = renderElevesTable(filtered);
}

function filterElevesByClasse(classeId) {
  const filtered = classeId
    ? elevesData.filter(e => String(e.classe_id) === classeId)
    : elevesData;
  document.getElementById('eleves-table-container').innerHTML = renderElevesTable(filtered);
}

function filterElevesByStatut(statut) {
  const filtered = statut ? elevesData.filter(e => e.statut === statut) : elevesData;
  document.getElementById('eleves-table-container').innerHTML = renderElevesTable(filtered);
}

async function openEleveModal(eleve = null) {
  let classes = [], niveaux = [];
  try {
    const [dc, dn] = await Promise.all([API.getClasses(), API.getNiveaux()]);
    classes = dc.classes || []; niveaux = dn.niveaux || [];
  } catch (err) {
    console.error('Erreur chargement données:', err);
    showToast('Erreur de chargement des données', 'error');
  }

  const isEdit = !!eleve;
  const title = isEdit ? 'Modifier l\'élève' : 'Inscrire un nouvel élève';
  window.currentEleveId = eleve?.id || null;

  const body = `
    <div class="form-group" style="text-align:center;margin-bottom:20px">
      <label>Photo d'identité</label>
      <div style="margin-top:10px">
        ${isEdit && eleve?.photo ? `<img src="${eleve.photo}" id="preview-photo" style="width:100px;height:100px;border-radius:50%;object-fit:cover;border:2px solid var(--primary)" />` : `<div id="preview-photo" class="user-avatar" style="width:100px;height:100px;font-size:36px;background:var(--primary);margin:0 auto">${(eleve?.prenom||'?')[0]}${(eleve?.nom||'?')[0]}</div>`}
      </div>
      <div style="margin-top:10px">
        <input type="file" id="f-photo" accept="image/*" onchange="previewImage(this)" style="display:none" />
        <button type="button" class="btn-secondary" onclick="document.getElementById('f-photo').click()"><i class="fas fa-camera"></i> ${isEdit ? 'Changer la photo' : 'Ajouter une photo'}</button>
        ${isEdit && eleve?.photo ? `<button type="button" class="btn-icon delete" onclick="deleteElevePhoto(${eleve.id})" title="Supprimer la photo"><i class="fas fa-trash"></i></button>` : ''}
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Prénom *</label>
        <input type="text" id="f-prenom" value="${eleve?.prenom||''}" required />
      </div>
      <div class="form-group">
        <label>Nom *</label>
        <input type="text" id="f-nom" value="${eleve?.nom||''}" required />
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Email</label>
        <input type="email" id="f-email" value="${eleve?.email||''}" />
      </div>
      <div class="form-group">
        <label>Téléphone</label>
        <input type="text" id="f-telephone" value="${eleve?.telephone||''}" />
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Date de naissance *</label>
        <input type="date" id="f-datenaissance" value="${eleve?.date_naissance?.split('T')[0]||''}" required />
      </div>
      <div class="form-group">
        <label>Sexe *</label>
        <select id="f-sexe">
          <option value="M" ${eleve?.sexe==='M'?'selected':''}>Masculin</option>
          <option value="F" ${eleve?.sexe==='F'?'selected':''}>Féminin</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Lieu de naissance</label>
        <input type="text" id="f-lieu" value="${eleve?.lieu_naissance||''}" />
      </div>
      <div class="form-group">
        <label>Classe</label>
        <select id="f-classe">
          <option value="">-- Sélectionner --</option>
          ${classes.map(c => `<option value="${c.id}" ${eleve?.classe_id==c.id?'selected':''}>${escapeHTML(c.nom)}</option>`).join('')}
        </select>
      </div>
    </div>
    ${!isEdit ? `
    <div class="form-row">
      <div class="form-group">
        <label>Mot de passe *</label>
        <input type="password" id="f-mdp" placeholder="Minimum 6 caractères" />
      </div>
      <div class="form-group">
        <label>Statut</label>
        <select id="f-statut">
          <option value="actif">Actif</option>
          <option value="exclu">Exclu</option>
        </select>
      </div>
    </div>` : `
    <div class="form-group">
      <label>Statut</label>
      <select id="f-statut">
        <option value="actif" ${eleve?.statut==='actif'?'selected':''}>Actif</option>
        <option value="diplome" ${eleve?.statut==='diplome'?'selected':''}>Diplômé</option>
        <option value="exclu" ${eleve?.statut==='exclu'?'selected':''}>Exclu</option>
        <option value="transfere" ${eleve?.statut==='transfere'?'selected':''}>Transféré</option>
      </select>
    </div>`}
    <div id="form-error" class="alert alert-danger" style="display:none"></div>
  `;

  const footer = `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveEleve(${eleve?.id||'null'})">
      <i class="fas fa-save"></i> ${isEdit ? 'Enregistrer' : 'Inscrire'}
    </button>
  `;

  openModal(title, body, footer);
}

async function editEleve(id) {
  try {
    const data = await API.getEleve(id);
    openEleveModal(data.eleve);
  } catch (err) { showToast(err.message, 'error'); }
}

async function saveEleve(id) {
  const errBox = document.getElementById('form-error');
  errBox.style.display = 'none';

  const payload = {
    prenom:          document.getElementById('f-prenom')?.value.trim(),
    nom:             document.getElementById('f-nom')?.value.trim(),
    email:           document.getElementById('f-email')?.value.trim(),
    telephone:       document.getElementById('f-telephone')?.value.trim(),
    date_naissance:  document.getElementById('f-datenaissance')?.value,
    sexe:            document.getElementById('f-sexe')?.value,
    lieu_naissance:  document.getElementById('f-lieu')?.value.trim(),
    classe_id:       document.getElementById('f-classe')?.value || null,
    statut:          document.getElementById('f-statut')?.value,
  };

  if (!id) payload.mot_de_passe = document.getElementById('f-mdp')?.value;

  if (!payload.prenom || !payload.nom || !payload.date_naissance) {
    errBox.textContent = 'Veuillez remplir tous les champs obligatoires.';
    errBox.style.display = 'block';
    return;
  }

  try {
    let eleveId;
    if (id) {
      await API.updateEleve(id, payload);
      showToast('Élève modifié avec succès', 'success');
      eleveId = id;
    } else {
      const result = await API.createEleve(payload);
      showToast('Élève inscrit avec succès', 'success');
      eleveId = result.id;
    }

    // Upload photo if selected
    const fileInput = document.getElementById('f-photo');
    if (fileInput && fileInput.files[0]) {
      try {
        await API.uploadElevePhoto(eleveId, fileInput.files[0]);
        showToast('Photo téléchargée avec succès', 'success');
      } catch (photoErr) {
        console.error('Erreur upload photo:', photoErr);
        showToast('Élève enregistré mais erreur upload photo', 'warning');
      }
    }

    closeModal();
    loadEleves();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.style.display = 'block';
  }
}

async function deleteEleve(id) {
  if (!confirm('Confirmer la suppression de cet élève ?')) return;
  try {
    await API.deleteEleve(id);
    showToast('Élève supprimé', 'success');
    loadEleves();
  } catch (err) { showToast(err.message, 'error'); }
}

function previewImage(input) {
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const preview = document.getElementById('preview-photo');
      if (preview.tagName === 'DIV') {
        preview.outerHTML = `<img src="${e.target.result}" id="preview-photo" style="width:100px;height:100px;border-radius:50%;object-fit:cover;border:2px solid var(--primary)" />`;
      } else {
        preview.src = e.target.result;
      }
    };
    reader.readAsDataURL(input.files[0]);
  }
}

async function uploadElevePhoto() {
  // Cette fonction n'est plus utilisée - l'upload se fait lors de la sauvegarde
  const fileInput = document.getElementById('f-photo');
  if (!fileInput || !fileInput.files[0]) {
    showToast('Veuillez sélectionner une photo', 'error');
    return;
  }

  try {
    const result = await API.uploadElevePhoto(window.currentEleveId, fileInput.files[0]);
    showToast('Photo téléchargée avec succès', 'success');
    closeModal();
    loadEleves();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteElevePhoto(id) {
  if (!confirm('Supprimer la photo de cet élève ?')) return;
  try {
    await API.deleteElevePhoto(id);
    showToast('Photo supprimée', 'success');
    closeModal();
    loadEleves();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function viewEleve(id) {
  try {
    const data = await API.getEleve(id);
    const e = data.eleve;
    const body = `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:1rem">
        ${e.photo ? `<img src="${e.photo}" style="width:56px;height:56px;border-radius:50%;object-fit:cover" />` : `<div class="user-avatar" style="width:56px;height:56px;font-size:18px">${e.prenom[0]}${e.nom[0]}</div>`}
        <div>
          <div style="font-size:18px;font-weight:700">${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</div>
          <div class="text-muted">Matricule : ${escapeHTML(e.matricule)}</div>
          ${badgeStatut(e.statut)}
        </div>
      </div>
      <table style="width:100%;font-size:13px">
        <tr><td class="text-muted" style="padding:6px 0;width:40%">Classe</td><td>${escapeHTML(e.classe_nom)||'—'}</td></tr>
        <tr><td class="text-muted" style="padding:6px 0">Date de naissance</td><td>${formatDate(e.date_naissance)}</td></tr>
        <tr><td class="text-muted" style="padding:6px 0">Lieu de naissance</td><td>${escapeHTML(e.lieu_naissance)||'—'}</td></tr>
        <tr><td class="text-muted" style="padding:6px 0">Email</td><td>${escapeHTML(e.email)||'—'}</td></tr>
        <tr><td class="text-muted" style="padding:6px 0">Téléphone</td><td>${escapeHTML(e.telephone)||'—'}</td></tr>
        <tr><td class="text-muted" style="padding:6px 0">Sexe</td><td>${e.sexe === 'M' ? 'Masculin' : 'Féminin'}</td></tr>
      </table>
    `;
    openModal('Dossier élève', body, `<button class="btn-secondary" onclick="closeModal()">Fermer</button><button class="btn-primary" onclick="closeModal();editEleve(${e.id})"><i class="fas fa-edit"></i> Modifier</button>`);
  } catch (err) { showToast(err.message, 'error'); }
}