/**
 * app.js - Controlador multipantalla para cada vista independiente
 */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;

  if (page === 'login') initLogin();
  if (page === 'gen-form') initGenForm();
  if (page === 'gen-history') initGenHistory();
  if (page === 'rec-list') initRecList();
  if (page === 'rec-route') initRecRoute();
  if (page === 'rec-history') initRecHistory();
  if (page === 'mun-dashboard') initMunDashboard();
  if (page === 'mun-detail') initMunDetail();
});

/* ==========================================================================
   1. LOGIN (index.html)
   ========================================================================== */
function initLogin() {
  const loginForm = document.getElementById('loginForm');
  const quickBtns = document.querySelectorAll('[data-quick-role]');

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('loginName').value.trim();
      const role = document.getElementById('loginRole').value;

      if (!name || !role) {
        showAlert('❌ Error: Por favor completa tu nombre y selecciona tu segmento para ingresar.', 'error');
        return;
      }

      const db = getDB();
      let user = db.users.find(u => u.role === role && u.name.toLowerCase().includes(name.toLowerCase()));

      if (!user) {
        user = {
          id: 'u-' + Date.now(),
          name: name,
          role: role,
          address: 'Vivienda registrada',
          points: 0,
          completedCount: 0
        };
        db.users.push(user);
        saveDB(db);
      }

      setCurrentUser(user);
      redirectByRole(role);
    });
  }

  quickBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetRole = btn.dataset.quickRole;
      const db = getDB();
      const demoUser = db.users.find(u => u.role === targetRole);
      setCurrentUser(demoUser);
      redirectByRole(targetRole);
    });
  });
}

function redirectByRole(role) {
  if (role === 'generador') window.location.href = './perfil-1.html';
  if (role === 'recolector') window.location.href = './perfil-2.html';
  if (role === 'municipalidad') window.location.href = './perfil-3.html';
}

/* ==========================================================================
   2. GENERADOR - PANTALLA DE REGISTRO (perfil-1.html)
   ========================================================================== */
function initGenForm() {
  const user = getCurrentUser();
  if (!user || user.role !== 'generador') {
    window.location.href = './index.html';
    return;
  }

  const db = getDB();
  const dbUser = db.users.find(u => u.name === user.name && u.role === 'generador') || user;
  document.getElementById('userNameDisplay').textContent = dbUser.name;
  document.getElementById('userPointsDisplay').textContent = `${dbUser.points || 0} pts`;

  const addressInput = document.getElementById('pickupAddress');
  if (addressInput && dbUser.address) addressInput.value = dbUser.address;

  const form = document.getElementById('pickupForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const materials = Array.from(document.querySelectorAll('input[name="material"]:checked')).map(el => el.value);
    const weight = parseFloat(document.getElementById('pickupWeight').value);
    const address = document.getElementById('pickupAddress').value.trim();
    const schedule = document.getElementById('pickupSchedule').value.trim();

    if (materials.length === 0 || isNaN(weight) || weight <= 0 || !address || !schedule) {
      showAlert('❌ Error: Faltan datos por completar. Selecciona material, cantidad (kg), ubicación y horario.', 'error');
      return;
    }

    const currentDB = getDB();
    const todayStr = new Date().toISOString().split('T')[0];
    const todayCount = currentDB.pickups.filter(p => (p.dateStr || todayStr) === todayStr).length;

    if (todayCount >= 10) {
      showAlert('❌ Límite diario alcanzado (10/10): Ya se registró el máximo de 10 recojos para hoy.', 'error');
      return;
    }

    const pointsEarned = Math.round(weight * 10);
    const newPickup = {
      id: 'REC-' + Math.floor(100 + Math.random() * 900),
      generatorName: dbUser.name,
      materials: materials,
      weightKg: weight,
      address: address,
      schedule: schedule,
      status: 'pendiente',
      collectorName: null,
      pointsEarned: pointsEarned,
      dateStr: todayStr,
      acceptedAt: null,
      deadlineMinutes: 15
    };

    currentDB.pickups.unshift(newPickup);

    const userIdx = currentDB.users.findIndex(u => u.name === dbUser.name && u.role === 'generador');
    if (userIdx !== -1) {
      currentDB.users[userIdx].points = (currentDB.users[userIdx].points || 0) + pointsEarned;
      setCurrentUser(currentDB.users[userIdx]);
      document.getElementById('userPointsDisplay').textContent = `${currentDB.users[userIdx].points} pts`;
    }

    saveDB(currentDB);
    form.reset();
    if (addressInput && dbUser.address) addressInput.value = dbUser.address;

    showAlert(
      `✅ Se recibió tu confirmación, muchas gracias, ya llegará alguien. ¡Ganaste +${pointsEarned} puntos! ` +
      `<a href="./perfil-1-historial.html" class="btn-primary" style="margin-left:0.5rem; padding:0.35rem 0.8rem; font-size:0.9rem;">Ver en mi Historial →</a>`,
      'success'
    );
  });
}

/* ==========================================================================
   3. GENERADOR - PANTALLA DE HISTORIAL (perfil-1-historial.html)
   ========================================================================== */
function initGenHistory() {
  const user = getCurrentUser();
  if (!user || user.role !== 'generador') {
    window.location.href = './index.html';
    return;
  }

  const db = getDB();
  const dbUser = db.users.find(u => u.name === user.name && u.role === 'generador') || user;
  document.getElementById('userNameDisplay').textContent = dbUser.name;
  document.getElementById('userPointsDisplay').textContent = `${dbUser.points || 0} pts`;

  const myPickups = db.pickups.filter(p => p.generatorName === dbUser.name);
  const container = document.getElementById('generatorHistoryList');

  if (myPickups.length === 0) {
    container.innerHTML = '<p>Aún no has realizado solicitudes de recojo.</p>';
    return;
  }

  container.innerHTML = myPickups.map(p => `
    <div class="pickup-item">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>${p.id} — ${p.materials.join(', ')} (${p.weightKg} kg)</strong>
        <span class="badge badge-${p.status === 'completado' ? 'completed' : p.status === 'confirmado' ? 'confirmed' : 'pending'}">
          ${p.status.toUpperCase()}
        </span>
      </div>
      <div>📍 Ubicación: ${p.address}</div>
      <div>🕒 Horario: ${p.schedule}</div>
      <div style="color: var(--color-10-accent); font-weight:700;">⭐ Puntos ganados: +${p.pointsEarned} pts</div>
    </div>
  `).join('');
}

/* ==========================================================================
   4. RECOLECTOR - PANTALLA DE LUGARES DISPONIBLES (perfil-2.html)
   ========================================================================== */
function initRecList() {
  const user = getCurrentUser();
  if (!user || user.role !== 'recolector') {
    window.location.href = './index.html';
    return;
  }

  document.getElementById('collectorNameDisplay').textContent = user.name;
  const db = getDB();
  const completed = db.pickups.filter(p => p.status === 'completado' && p.collectorName === user.name);
  document.getElementById('collectorCompletedCount').textContent = `${completed.length} recojos`;

  // Si viene de terminar un recojo, mostrar mensaje de agradecimiento
  const justCompleted = sessionStorage.getItem('just_completed_id');
  if (justCompleted) {
    sessionStorage.removeItem('just_completed_id');
    showAlert(`🌟 ¡Gracias por su ayuda! El recojo ${justCompleted} fue completado. Aquí tienes la lista actualizada para seguir recolectando.`, 'success');
  }

  verifyOverduePickups();

  const available = db.pickups.filter(p => p.status === 'pendiente' || (p.status === 'confirmado' && p.collectorName === user.name));
  const container = document.getElementById('availablePickupsList');

  if (available.length === 0) {
    container.innerHTML = '<p>No hay lugares pendientes de recojo en este momento.</p>';
  } else {
    container.innerHTML = available.map(p => {
      const isConfirmed = p.status === 'confirmado';
      return `
        <div class="pickup-item">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong>${p.id} — ${p.generatorName}</strong>
            <span class="badge ${isConfirmed ? 'badge-confirmed' : 'badge-pending'}">
              ${isConfirmed ? 'CONFIRMADO EN CURSO' : 'DISPONIBLE'}
            </span>
          </div>
          <div>📦 Materiales: <strong>${p.materials.join(', ')}</strong> (${p.weightKg} kg)</div>
          <div>📍 Lugar: ${p.address}</div>
          <div>🕒 Horario: ${p.schedule}</div>
          <div style="margin-top:0.5rem;">
            ${!isConfirmed ? `
              <button class="btn-primary" onclick="acceptAndGoToRoute('${p.id}')">✅ Aceptar Recojo e Ir a Ruta →</button>
            ` : `
              <button class="btn-primary" onclick="goToRouteScreen('${p.id}')">🗺️ Ir a Pantalla de Ruta y Completar →</button>
            `}
          </div>
        </div>
      `;
    }).join('');
  }

  renderDailyPickupsChart();
}

window.acceptAndGoToRoute = function(id) {
  const db = getDB();
  const user = getCurrentUser();
  const idx = db.pickups.findIndex(p => p.id === id);
  if (idx === -1) return;

  db.pickups[idx].status = 'confirmado';
  db.pickups[idx].collectorName = user.name;
  db.pickups[idx].acceptedAt = Date.now();
  saveDB(db);

  sessionStorage.setItem('active_route_id', id);
  sessionStorage.setItem('just_accepted_id', id);
  window.location.href = './perfil-2-ruta.html';
};

window.goToRouteScreen = function(id) {
  sessionStorage.setItem('active_route_id', id);
  window.location.href = './perfil-2-ruta.html';
};

/* ==========================================================================
   5. RECOLECTOR - PANTALLA DE RUTA Y COMPLETAR (perfil-2-ruta.html)
   ========================================================================== */
function initRecRoute() {
  const user = getCurrentUser();
  if (!user || user.role !== 'recolector') {
    window.location.href = './index.html';
    return;
  }

  const db = getDB();
  let activeId = sessionStorage.getItem('active_route_id');
  let pickup = db.pickups.find(p => p.id === activeId && p.status === 'confirmado');

  if (!pickup) {
    pickup = db.pickups.find(p => p.status === 'confirmado' && p.collectorName === user.name);
  }

  if (!pickup) {
    window.location.href = './perfil-2.html';
    return;
  }

  if (sessionStorage.getItem('just_accepted_id')) {
    sessionStorage.removeItem('just_accepted_id');
    showAlert(`✅ Recojo ${pickup.id} CONFIRMADO. Sigue la ruta en el mapa y marca completado cuando recojas el material.`, 'success');
  }

  document.getElementById('routeTitle').textContent = `Ruta hacia ${pickup.address}`;
  document.getElementById('routeDetails').innerHTML = `
    <strong>Código:</strong> ${pickup.id} | <strong>Vecino:</strong> ${pickup.generatorName}<br>
    <strong>Materiales:</strong> ${pickup.materials.join(', ')} (${pickup.weightKg} kg)<br>
    <strong>Indicaciones:</strong> Avanza 3 cuadras recto y gira a la derecha hacia el destino marcado en verde.
  `;

  drawRouteCanvas(pickup.address);

  document.getElementById('btnCompletePickup').onclick = () => {
    const freshDB = getDB();
    const idx = freshDB.pickups.findIndex(p => p.id === pickup.id);
    if (idx !== -1) {
      freshDB.pickups[idx].status = 'completado';
      saveDB(freshDB);
    }
    sessionStorage.removeItem('active_route_id');
    sessionStorage.setItem('just_completed_id', pickup.id);
    window.location.href = './perfil-2.html';
  };

  document.getElementById('btnSimulateLate').onclick = () => {
    const freshDB = getDB();
    const idx = freshDB.pickups.findIndex(p => p.id === pickup.id);
    if (idx !== -1) {
      freshDB.pickups[idx].acceptedAt = Date.now() - (25 * 60 * 1000);
      saveDB(freshDB);
      verifyOverduePickups();
    }
  };

  setInterval(verifyOverduePickups, 5000);
}

function drawRouteCanvas(address) {
  const canvas = document.getElementById('routeCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.offsetWidth;
  canvas.height = 250;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 70); ctx.lineTo(canvas.width, 70);
  ctx.moveTo(0, 180); ctx.lineTo(canvas.width, 180);
  ctx.moveTo(canvas.width * 0.3, 0); ctx.lineTo(canvas.width * 0.3, canvas.height);
  ctx.moveTo(canvas.width * 0.75, 0); ctx.lineTo(canvas.width * 0.75, canvas.height);
  ctx.stroke();

  ctx.strokeStyle = '#166534';
  ctx.lineWidth = 5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.moveTo(50, 180);
  ctx.lineTo(canvas.width * 0.3, 180);
  ctx.lineTo(canvas.width * 0.3, 70);
  ctx.lineTo(canvas.width * 0.75, 70);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(50, 180, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Tu ubicación', 20, 212);

  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(canvas.width * 0.75, 70, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillText(`Destino: ${address}`, canvas.width * 0.5, 45);
}

function verifyOverduePickups() {
  const db = getDB();
  const user = getCurrentUser();
  if (!user) return;

  const overdue = db.pickups.find(p =>
    p.status === 'confirmado' &&
    p.collectorName === user.name &&
    p.acceptedAt &&
    (Date.now() - p.acceptedAt > p.deadlineMinutes * 60 * 1000)
  );

  if (overdue) {
    showAlert(`❌ Error: Debe completar el recojo ${overdue.id} (${overdue.address}). Ya habría llegado al lugar; por favor presione "Recojo Completado".`, 'error');
  }
}

/* ==========================================================================
   6. RECOLECTOR - PANTALLA DE HISTORIAL (perfil-2-historial.html)
   ========================================================================== */
function initRecHistory() {
  const user = getCurrentUser();
  if (!user || user.role !== 'recolector') {
    window.location.href = './index.html';
    return;
  }

  document.getElementById('collectorNameDisplay').textContent = user.name;
  const db = getDB();
  const completed = db.pickups.filter(p => p.status === 'completado' && p.collectorName === user.name);
  document.getElementById('collectorCompletedCount').textContent = `${completed.length} recojos`;

  const container = document.getElementById('collectorHistoryList');
  if (completed.length === 0) {
    container.innerHTML = '<p>Aún no tienes recolecciones completadas en tu historial.</p>';
  } else {
    container.innerHTML = completed.map(p => `
      <div class="pickup-item">
        <div style="display:flex; justify-content:space-between;">
          <strong>${p.id} — Vecino: ${p.generatorName}</strong>
          <span class="badge badge-completed">COMPLETADO</span>
        </div>
        <div>♻️ Materiales: ${p.materials.join(', ')} — <strong>${p.weightKg} kg</strong></div>
        <div>📍 Dirección: ${p.address}</div>
      </div>
    `).join('');
  }
}

/* ==========================================================================
   7. MUNICIPALIDAD - PANEL PRINCIPAL (perfil-3.html)
   ========================================================================== */
function initMunDashboard() {
  const user = getCurrentUser();
  if (!user || user.role !== 'municipalidad') {
    window.location.href = './index.html';
    return;
  }

  const db = getDB();
  const generators = db.users.filter(u => u.role === 'generador');
  const collectors = db.users.filter(u => u.role === 'recolector');
  const totalKg = db.pickups.reduce((sum, p) => sum + Number(p.weightKg || 0), 0);

  document.getElementById('statGenerators').textContent = generators.length;
  document.getElementById('statCollectors').textContent = collectors.length;
  document.getElementById('statTotalKg').textContent = `${totalKg} kg`;

  document.getElementById('generatorsTableBody').innerHTML = generators.map(g => `
    <tr>
      <td><strong>${g.name}</strong></td>
      <td>${g.address || 'Registrada'}</td>
      <td><strong>${g.points || 0} pts</strong></td>
    </tr>
  `).join('');

  document.getElementById('collectorsTableBody').innerHTML = collectors.map(c => {
    const count = db.pickups.filter(p => p.collectorName === c.name && p.status === 'completado').length;
    return `
      <tr>
        <td><strong>${c.name}</strong></td>
        <td>${c.zone || 'Zona Urbana'}</td>
        <td>${count} completados</td>
      </tr>
    `;
  }).join('');

  renderDailyPickupsChart();
}

/* ==========================================================================
   8. MUNICIPALIDAD - PANTALLA DE DETALLE Y DESCARGA (perfil-3-detalle.html)
   ========================================================================== */
function initMunDetail() {
  const user = getCurrentUser();
  if (!user || user.role !== 'municipalidad') {
    window.location.href = './index.html';
    return;
  }

  renderDetailTable();

  const btnExport = document.getElementById('btnExportReport');
  const btnZeroTest = document.getElementById('btnClearDataTest');

  if (btnExport) {
    btnExport.addEventListener('click', () => {
      const db = getDB();
      if (!db.pickups || db.pickups.length === 0) {
        showAlert('❌ Error: No hay datos disponibles (0 registros) para descargar el detalle.', 'error');
        return;
      }

      const totalKg = db.pickups.reduce((acc, p) => acc + Number(p.weightKg), 0);
      let content = `REPORTE DETALLADO MUNICIPAL - ECOCONECTA\n`;
      content += `Fecha: ${new Date().toLocaleString()}\n`;
      content += `Total Recojos: ${db.pickups.length} | Material Total: ${totalKg} kg\n`;
      content += `====================================================\n`;
      db.pickups.forEach(p => {
        content += `${p.id} | Reciclador: ${p.generatorName} | Material: ${p.materials.join(', ')} (${p.weightKg} kg) | Recolector: ${p.collectorName || 'Pendiente'} | Estado: ${p.status.toUpperCase()}\n`;
      });

      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Detalle_Municipal_Reciclaje_${Date.now()}.txt`;
      a.click();
      URL.revokeObjectURL(url);

      showAlert(`✅ Confirmación: Detalle completo descargado con éxito (${db.pickups.length} registros, ${totalKg} kg).`, 'success');
    });
  }

  if (btnZeroTest) {
    btnZeroTest.addEventListener('click', () => {
      const db = getDB();
      if (db.pickups.length > 0) {
        sessionStorage.setItem('backup_pickups', JSON.stringify(db.pickups));
        db.pickups = [];
        saveDB(db);
        btnZeroTest.textContent = '🔄 Restaurar Datos';
        showAlert('ℹ️ Registros puestos en 0 temporalmente para probar validación sin datos.', 'warning');
      } else {
        const backup = sessionStorage.getItem('backup_pickups');
        db.pickups = backup ? JSON.parse(backup) : INITIAL_DATA.pickups;
        saveDB(db);
        btnZeroTest.textContent = '🧪 Probar Estado en 0';
        showAlert('✅ Registros restaurados.', 'success');
      }
      renderDetailTable();
    });
  }
}

function renderDetailTable() {
  const db = getDB();
  const materialsTable = document.getElementById('materialsTableBody');
  if (!materialsTable) return;

  if (db.pickups.length === 0) {
    materialsTable.innerHTML = `<tr><td colspan="6" style="text-align:center; font-weight:bold; color:#991b1b;">0 registros disponibles (No hay datos)</td></tr>`;
  } else {
    materialsTable.innerHTML = db.pickups.map(p => `
      <tr>
        <td><strong>${p.id}</strong></td>
        <td>${p.generatorName}</td>
        <td>${p.materials.join(', ')}</td>
        <td><strong>${p.weightKg} kg</strong></td>
        <td>${p.address}</td>
        <td>${p.collectorName || 'Sin asignar'} (${p.status.toUpperCase()})</td>
      </tr>
    `).join('');
  }
}

/* ==========================================================================
   GRÁFICA DE BARRAS (LÍMITE 10 RECOJOS / DÍA)
   ========================================================================== */
function renderDailyPickupsChart() {
  const chartContainer = document.getElementById('dailyBarChart');
  const labelsContainer = document.getElementById('dailyBarLabels');
  if (!chartContainer || !labelsContainer) return;

  const db = getDB();
  const MAX_LIMIT = 10;
  const daysNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().split('T')[0];
    const label = i === 0 ? 'Hoy' : `${daysNames[d.getDay()]} ${d.getDate()}`;
    last7Days.push({ iso, label, isToday: i === 0 });
  }

  chartContainer.innerHTML = '';
  labelsContainer.innerHTML = '';

  last7Days.forEach(day => {
    const count = db.pickups.filter(p => (p.dateStr || last7Days[6].iso) === day.iso).length;
    const clampedCount = Math.min(count, MAX_LIMIT);
    const heightPercent = (clampedCount / MAX_LIMIT) * 100;

    let statusClass = '';
    if (count >= MAX_LIMIT) statusClass = 'full-limit';
    else if (count >= 8) statusClass = 'near-limit';

    chartContainer.innerHTML += `
      <div class="bar-col">
        <div class="bar-fill ${statusClass}" style="height: ${heightPercent}%;">
          <span class="bar-value">${count}/10</span>
        </div>
      </div>
    `;

    labelsContainer.innerHTML += `
      <div style="${day.isToday ? 'color: var(--color-10-accent); text-decoration: underline;' : ''}">
        ${day.label}
      </div>
    `;
  });
}