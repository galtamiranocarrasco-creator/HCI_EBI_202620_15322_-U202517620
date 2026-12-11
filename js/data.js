/**
 * data.js - Base de datos local y gestión de sesiones entre pantallas
 */
const STORAGE_KEY = 'ecoconecta_data_v2';

const INITIAL_DATA = {
  users: [
    { id: 'u1', name: 'María González', role: 'generador', address: 'Av. Los Olivos 450, Dpto 201', points: 140 },
    { id: 'u2', name: 'Carlos Mendoza', role: 'generador', address: 'Jr. Las Magnolias 128', points: 80 },
    { id: 'r1', name: 'Jorge Quispe (EcoRuta)', role: 'recolector', zone: 'Sector Norte y Centro', completedCount: 18 },
    { id: 'r2', name: 'Ana Torres (ReciclaYa)', role: 'recolector', zone: 'Sector Sur', completedCount: 24 },
    { id: 'm1', name: 'Gerencia Ambiental Municipal', role: 'municipalidad', department: 'Gestión de Residuos' }
  ],
  pickups: [
    {
      id: 'REC-101',
      generatorName: 'María González',
      materials: ['Plástico PET', 'Cartón y Papel'],
      weightKg: 8,
      address: 'Av. Los Olivos 450, Dpto 201',
      schedule: 'Hoy, 15:00 - 17:00',
      status: 'completado',
      collectorName: 'Jorge Quispe (EcoRuta)',
      pointsEarned: 80,
      dateStr: new Date().toISOString().split('T')[0],
      acceptedAt: null,
      deadlineMinutes: 15
    },
    {
      id: 'REC-102',
      generatorName: 'Carlos Mendoza',
      materials: ['Vidrio', 'Metales / Latas'],
      weightKg: 12,
      address: 'Jr. Las Magnolias 128',
      schedule: 'Hoy, 16:00 - 18:00',
      status: 'pendiente',
      collectorName: null,
      pointsEarned: 120,
      dateStr: new Date().toISOString().split('T')[0],
      acceptedAt: null,
      deadlineMinutes: 15
    }
  ]
};

function getDB() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATA));
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }
  return JSON.parse(raw);
}

function saveDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function getCurrentUser() {
  const raw = sessionStorage.getItem('ecoconecta_user');
  return raw ? JSON.parse(raw) : null;
}

function setCurrentUser(user) {
  sessionStorage.setItem('ecoconecta_user', JSON.stringify(user));
}

function logoutUser() {
  sessionStorage.removeItem('ecoconecta_user');
  window.location.href = './index.html';
}