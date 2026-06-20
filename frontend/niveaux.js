/* =============================================
   frontend/niveaux.js — Gestion des Niveaux
   ============================================= */

let niveauxData = [];

async function loadNiveaux() {
  try {
    const data = await API.getNiveaux();
    niveauxData = data.niveaux || [];
    renderNiveauxPage(niveauxData);
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}

function renderNiveauxPage(niveaux) {
  const html = `
    <div class="page-header">
      <div>
        <h2>Niveaux</h2>
        <p>${niveaux.length} niveau(x) trouvé(s)</p>
      </div>
      <button class="btn-primary" onclick="openNiveauModal()"><i class="fas fa-plus"></i> Nouveau niveau</button>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="search-input" style="flex:1;max-width:300px">
          <i class="fas fa-search"></i>
          <input type="text" id="search-niveau" placeholder="Rechercher..." oninput="filterNiveaux(this.value)" />
        </div>
      </div>
      <div id="niveaux-table-container">
        ${renderNiveauxTable(niveaux)}
      </div>
    </div>
  `;
  document.getElementById('page-content').innerHTML = html;
}

function renderNiveauxTable(niveaux) {
  if (!niveaux.length) {
    return '<div class="empty-state"><i class="fas fa-layer-group"></i><p>Aucun niveau trouvé</p></div>';
  }
  const rows = niveaux.map(n => `
    <tr>
      <td><strong>${escapeHTML(n.nom)}</strong></td>
      <td><span class="badge badge-info">${n.ordre || 0}</span></td>
      <td>
        <button class="btn-icon edit" onclick="editNiveau(${n.id})" title="Modifier"><i class="fas fa-edit"></i></button>
        <button class="btn-icon delete" onclick="deleteNiveau(${n.id})" title="Supprimer"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `);
  return renderTable(['Nom du niveau', 'Ordre', 'Actions'], rows, 'Aucun niveau');
}

function filterNiveaux(q) {
  const filtered = niveauxData.filter(n =>
    n.nom.toLowerCase().includes(q.toLowerCase())
  );
  document.getElementById('niveaux-table-container').innerHTML = renderNiveauxTable(filtered);
}

function openNiveauModal(id = null) {
  const niveau = niveauxData.find(n => n.id === id);
  const title = niveau ? 'Modifier un niveau' : 'Créer un niveau';
  
  const bodyHTML = `
    <form id="niveau-form" class="form-group">
      <label>Nom du niveau</label>
      <input type="text" id="niveau-nom" placeholder="ex: 6ème" value="${niveau ? escapeHTML(niveau.nom) : ''}" required />
      
      <label style="margin-top:15px">Ordre</label>
      <input type="number" id="niveau-ordre" placeholder="0" value="${niveau ? niveau.ordre || 0 : 0}" />
    </form>
  `;

  const footerHTML = `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveNiveau(${id || 'null'})">Enregistrer</button>
  `;

  openModal(title, bodyHTML, footerHTML);
}

async function saveNiveau(id) {
  const nom = document.getElementById('niveau-nom').value.trim();
  const ordre = document.getElementById('niveau-ordre').value;

  if (!nom) {
    showToast('Le nom est requis', 'error');
    return;
  }

  try {
    const data = { nom, ordre: parseInt(ordre) || 0 };
    if (id) {
      await API.put(`/niveaux/${id}`, data);
      showToast('Niveau mis à jour', 'success');
    } else {
      await API.post('/niveaux', data);
      showToast('Niveau créé', 'success');
    }
    closeModal();
    loadNiveaux();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function editNiveau(id) {
  openNiveauModal(id);
}

async function deleteNiveau(id) {
  if (!confirm('Êtes-vous sûr de vouloir supprimer ce niveau?')) return;

  try {
    await API.delete(`/niveaux/${id}`);
    showToast('Niveau supprimé', 'success');
    loadNiveaux();
  } catch (err) {
    showToast(err.message, 'error');
  }
}
