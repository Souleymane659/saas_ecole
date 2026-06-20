/* =============================================
   js/pages/dashboard.js
   ============================================= */

async function loadDashboard() {
  try {
    const data = await API.getDashboard();
    const d = data.stats;

    document.getElementById('page-content').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon purple"><i class="fas fa-user-graduate"></i></div>
          <div class="stat-info">
            <div class="stat-value">${d.total_eleves || 0}</div>
            <div class="stat-label">Élèves inscrits</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon teal"><i class="fas fa-chalkboard-teacher"></i></div>
          <div class="stat-info">
            <div class="stat-value">${d.total_enseignants || 0}</div>
            <div class="stat-label">Enseignants</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon blue"><i class="fas fa-door-open"></i></div>
          <div class="stat-info">
            <div class="stat-value">${d.total_classes || 0}</div>
            <div class="stat-label">Classes actives</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon amber"><i class="fas fa-money-bill-wave"></i></div>
          <div class="stat-info">
            <div class="stat-value">${formatMoney(d.total_paiements || 0)}</div>
            <div class="stat-label">Revenus du mois</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon danger"><i class="fas fa-calendar-times"></i></div>
          <div class="stat-info">
            <div class="stat-value">${d.absences_semaine || 0}</div>
            <div class="stat-label">Absences cette semaine</div>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="chart-card">
          <div class="card-header" style="padding:0 0 1rem"><h3>Activité récente</h3></div>
          <ul class="activity-list">
            ${(d.activites || []).map(a => `
              <li class="activity-item">
                <div class="activity-dot" style="background:${a.color || '#534AB7'}"></div>
                <div>
                  <div style="font-size:13px">${escapeHTML(a.message)}</div>
                  <div class="text-muted" style="font-size:11px">${formatDate(a.date)}</div>
                </div>
              </li>
            `).join('') || '<li class="activity-item text-muted">Aucune activité récente</li>'}
          </ul>
        </div>

        <div class="chart-card">
          <div class="card-header" style="padding:0 0 1rem"><h3>Répartition des élèves par niveau</h3></div>
          ${(d.repartition || []).length ? `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${d.repartition.map(r => `
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
                    <span>${escapeHTML(r.niveau)}</span><span><b>${r.total}</b></span>
                  </div>
                  <div style="background:#f0f0f0;border-radius:10px;height:8px;overflow:hidden">
                    <div style="background:var(--primary);height:100%;width:${Math.min(100,(r.total/Math.max(...d.repartition.map(x=>x.total)))*100)}%;border-radius:10px;transition:width 0.5s"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<div class="empty-state"><p>Aucune donnée</p></div>'}
        </div>
      </div>
    `;
  } catch (err) {
    document.getElementById('page-content').innerHTML = `<div class="alert alert-danger">${err.message}</div>`;
  }
}