/* =============================================
   js/pages/notes.js
   ============================================= */
async function loadNotes() {
  try {
    const data = await API.getNotes();
    const notes = data.notes || [];
    document.getElementById('page-content').innerHTML = `
      <div class="page-header">
        <div><h2>Notes</h2><p>${notes.length} note(s)</p></div>
        ${Auth.hasRole('admin','directeur','enseignant') ? `<button class="btn-primary" onclick="openNoteModal()"><i class="fas fa-plus"></i> Ajouter une note</button>` : ''}
      </div>
      <div class="card">
        <div class="card-header">
          <div class="filter-bar" style="margin:0;flex:1">
            <select class="filter-select" onchange="loadNotesByClasse(this.value)">
              <option value="">Toutes les classes</option>
            </select>
            <select class="filter-select" id="filter-periode">
              <option value="">Toutes les périodes</option>
            </select>
          </div>
        </div>
        ${renderNotesTable(notes)}
      </div>
    `;
  } catch (err) { document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`; }
}

function renderNotesTable(notes) {
  if (!notes.length) return '<div class="empty-state"><i class="fas fa-star-half-alt"></i><p>Aucune note</p></div>';
  const rows = notes.map(n => `
    <tr>
      <td>${escapeHTML(n.eleve_prenom)} ${escapeHTML(n.eleve_nom)}</td>
      <td>${escapeHTML(n.matiere_nom)}</td>
      <td>${formatNote(n.note)}</td>
      <td><span class="badge badge-info">${n.type_evaluation}</span></td>
      <td>${escapeHTML(n.periode_nom)}</td>
      <td>${formatDate(n.date_evaluation)}</td>
      <td>
        ${Auth.hasRole('admin','directeur','enseignant') ? `
          <button class="btn-icon edit" onclick="editNote(${n.id})"><i class="fas fa-edit"></i></button>
          <button class="btn-icon delete" onclick="deleteNote(${n.id})"><i class="fas fa-trash"></i></button>
        ` : ''}
      </td>
    </tr>
  `);
  return renderTable(['Élève','Matière','Note','Type','Période','Date','Actions'], rows);
}

async function openNoteModal(note = null) {
  let eleves = [], matieres = [], enseignants = [], periodes = [];
  try {
    const [de, dm, dens, dp] = await Promise.all([API.getEleves(), API.getMatieres(), API.getEnseignants(), API.getPeriodes()]);
    eleves = de.eleves; matieres = dm.matieres; enseignants = dens.enseignants; periodes = dp.periodes;
  } catch {}
  const isEdit = !!note;
  const body = `
    <div class="form-group"><label>Élève *</label>
      <select id="n-eleve">
        <option value="">-- Sélectionner --</option>
        ${eleves.map(e => `<option value="${e.id}" ${note?.eleve_id==e.id?'selected':''}>${escapeHTML(e.prenom)} ${escapeHTML(e.nom)}</option>`).join('')}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Matière *</label>
        <select id="n-matiere">
          <option value="">-- Sélectionner --</option>
          ${matieres.map(m => `<option value="${m.id}" ${note?.matiere_id==m.id?'selected':''}>${escapeHTML(m.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Enseignant *</label>
        <select id="n-enseignant">
          <option value="">-- Sélectionner --</option>
          ${enseignants.map(ens => `<option value="${ens.id}" ${note?.enseignant_id==ens.id?'selected':''}>${escapeHTML(ens.prenom)} ${escapeHTML(ens.nom)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Période *</label>
        <select id="n-periode">
          <option value="">-- Sélectionner --</option>
          ${periodes.map(p => `<option value="${p.id}" ${note?.periode_id==p.id?'selected':''}>${escapeHTML(p.nom)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Note (sur 20) *</label><input type="number" id="n-note" value="${note?.note||''}" min="0" max="20" step="0.25" /></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Type d'évaluation</label>
        <select id="n-type">
          <option value="devoir" ${note?.type_evaluation==='devoir'?'selected':''}>Devoir</option>
          <option value="examen" ${note?.type_evaluation==='examen'?'selected':''}>Examen</option>
          <option value="controle" ${note?.type_evaluation==='controle'?'selected':''}>Contrôle</option>
          <option value="participation" ${note?.type_evaluation==='participation'?'selected':''}>Participation</option>
        </select>
      </div>
      <div class="form-group"><label>Date d'évaluation *</label><input type="date" id="n-date" value="${note?.date_evaluation?.split('T')[0]||''}" /></div>
    </div>
    <div class="form-group"><label>Commentaire</label><input type="text" id="n-commentaire" value="${note?.commentaire||''}" /></div>
    <div id="n-error" class="alert alert-danger" style="display:none"></div>
  `;
  openModal(isEdit ? 'Modifier la note' : 'Ajouter une note', body, `
    <button class="btn-secondary" onclick="closeModal()">Annuler</button>
    <button class="btn-primary" onclick="saveNote(${note?.id||'null'})"><i class="fas fa-save"></i> Enregistrer</button>
  `);
}

async function editNote(id) {
  try {
    const d = await API.get(`/notes/${id}`);
    openNoteModal(d.note);
  } catch (e) { showToast(e.message, 'error'); }
}

async function saveNote(id) {
  const errBox = document.getElementById('n-error');
  errBox.style.display = 'none';
  const payload = {
    eleve_id: document.getElementById('n-eleve').value,
    matiere_id: document.getElementById('n-matiere').value,
    enseignant_id: document.getElementById('n-enseignant').value,
    periode_id: document.getElementById('n-periode').value,
    note: document.getElementById('n-note').value,
    type_evaluation: document.getElementById('n-type').value,
    date_evaluation: document.getElementById('n-date').value,
    commentaire: document.getElementById('n-commentaire').value,
  };
  try {
    if (id) await API.updateNote(id, payload);
    else await API.createNote(payload);
    showToast('Note enregistrée', 'success');
    closeModal(); loadNotes();
  } catch (e) { errBox.textContent = e.message; errBox.style.display = 'block'; }
}

async function deleteNote(id) {
  if (!confirm('Supprimer cette note ?')) return;
  try { await API.deleteNote(id); showToast('Supprimée', 'success'); loadNotes(); }
  catch (e) { showToast(e.message, 'error'); }
}

async function loadNotesByClasse(classeId) {
  const q = classeId ? `?classe_id=${classeId}` : '';
  try {
    const d = await API.getNotes(q);
    document.querySelector('.card').querySelector('.table-wrapper, .empty-state').outerHTML = renderNotesTable(d.notes||[]);
  } catch {}
}