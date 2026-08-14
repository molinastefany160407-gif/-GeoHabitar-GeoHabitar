// --- BASE DE DATOS INICIAL DE LOTES ---
const lotesIniciales = [
  { id: "M1-L01", manzana: "A", numero: "01", area: 150, poste: "3m", precio: 45000000, estado: "disponible", comprador: null, coords: [[7.9825, -75.1985], [7.9828, -75.1985], [7.9828, -75.1981], [7.9825, -75.1981]] },
  { id: "M1-L02", manzana: "A", numero: "02", area: 160, poste: "1m (Frente)", precio: 48000000, estado: "reservado", comprador: "Carlos Mendoza", coords: [[7.9825, -75.1981], [7.9828, -75.1981], [7.9828, -75.1977], [7.9825, -75.1977]] },
  { id: "M1-L03", manzana: "A", numero: "03", area: 180, poste: "5m", precio: 54000000, estado: "vendido", comprador: "María Gómez", coords: [[7.9825, -75.1977], [7.9828, -75.1977], [7.9828, -75.1973], [7.9825, -75.1973]] },
  { id: "M2-L01", manzana: "B", numero: "01", area: 200, poste: "Esquina", precio: 60000000, estado: "disponible", comprador: null, coords: [[7.9820, -75.1985], [7.9823, -75.1985], [7.9823, -75.1981], [7.9820, -75.1981]] }
];

// Ubicación de Postes Eléctricos
const postesLuz = [
  { lat: 7.9828, lng: -75.1981, label: "Poste de Red #1" },
  { lat: 7.9820, lng: -75.1985, label: "Poste Transformador #2" }
];

// --- VARIABLES GLOBALES ---
let dbLotes = [];
let rolActual = 'cliente'; // 'cliente' o 'ingeniero'
let map = null;
let mapaCapas = {};
let loteSeleccionado = null;

// --- INICIALIZACIÓN ---
window.onload = function() {
  cargarBD();
};

function cargarBD() {
  const data = localStorage.getItem('habitarGeo_DB');
  dbLotes = data ? JSON.parse(data) : lotesIniciales;
}

function guardarBD() {
  localStorage.setItem('habitarGeo_DB', JSON.stringify(dbLotes));
  renderDashboardData();
}

// --- GESTIÓN DE ROLES Y LOGIN ---
function seleccionarRolLogin(rol) {
  rolActual = rol;
  document.getElementById('btn-role-cliente').classList.toggle('active', rol === 'cliente');
  document.getElementById('btn-role-ingeniero').classList.toggle('active', rol === 'ingeniero');

  const creds = document.getElementById('campo-credenciales');
  creds.style.display = rol === 'ingeniero' ? 'block' : 'none';
}

function iniciarSesion(e) {
  e.preventDefault();

  if (rolActual === 'ingeniero') {
    const user = document.getElementById('login-user').value;
    const pass = document.getElementById('login-pass').value;

    if (!user || !pass) {
      alert("Por favor ingrese usuario y contraseña de Ingeniero.");
      return;
    }
  }

  // Ocultar modal de login
  document.getElementById('login-screen').classList.remove('active');

  // Ajustar Interfaz según Rol
  configurarInterfazPorRol();
}

function cerrarSesion() {
  document.getElementById('login-screen').classList.add('active');
}

function configurarInterfazPorRol() {
  const isIng = rolActual === 'ingeniero';

  // Mostrar / Ocultar Pestaña Dashboard
  document.getElementById('tab-btn-dash').style.display = isIng ? 'flex' : 'none';
  document.getElementById('user-display-name').innerText = isIng ? 'Ing. Residente' : 'Cliente / Visitante';
  document.getElementById('user-display-role').innerText = isIng ? 'Modo Administrador' : 'Modo Consulta';
  document.getElementById('user-avatar').innerText = isIng ? 'ING' : 'CLI';

  // Ajustar paneles en el mapa
  document.getElementById('panel-modo-ing').style.display = isIng ? 'block' : 'none';
  document.getElementById('panel-modo-cliente').style.display = isIng ? 'none' : 'block';

  // Navegar a la página correspondiente
  if (isIng) {
    switchTab('dashboard');
  } else {
    switchTab('mapa');
  }
}

// --- NAVEGACIÓN ENTRE PÁGINAS ---
function switchTab(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.view-page').forEach(p => p.classList.remove('active'));

  if (tab === 'dashboard') {
    document.getElementById('tab-btn-dash').classList.add('active');
    document.getElementById('page-dashboard').classList.add('active');
    renderDashboardData();
  } else if (tab === 'mapa') {
    document.getElementById('tab-btn-mapa').classList.add('active');
    document.getElementById('page-mapa').classList.add('active');
    
    if (!map) {
      setTimeout(() => { initMap(); }, 150);
    }
  }
}

// --- RENDERING DASHBOARD ---
function renderDashboardData() {
  const total = dbLotes.length;
  const disp = dbLotes.filter(l => l.estado === 'disponible').length;
  const res = dbLotes.filter(l => l.estado === 'reservado').length;
  const ven = dbLotes.filter(l => l.estado === 'vendido').length;
  const recaudo = dbLotes.filter(l => l.estado !== 'disponible').reduce((sum, l) => sum + l.precio, 0);

  document.getElementById('kpi-total-lotes').innerText = total;
  document.getElementById('kpi-vendidos').innerText = `${ven + res} / ${total}`;
  document.getElementById('kpi-recaudo').innerText = formatMoneda(recaudo);
  document.getElementById('kpi-disponibles').innerText = disp;

  // Porcentajes
  document.getElementById('pct-disp').innerText = Math.round((disp/total)*100) + '%';
  document.getElementById('bar-disp').style.width = (disp/total)*100 + '%';

  document.getElementById('pct-res').innerText = Math.round((res/total)*100) + '%';
  document.getElementById('bar-res').style.width = (res/total)*100 + '%';

  document.getElementById('pct-ven').innerText = Math.round((ven/total)*100) + '%';
  document.getElementById('bar-ven').style.width = (ven/total)*100 + '%';

  // Tabla
  const tbody = document.getElementById('tabla-lotes-body');
  tbody.innerHTML = '';
  dbLotes.forEach(l => {
    tbody.innerHTML += `
      <tr>
        <td><strong>${l.id}</strong></td>
        <td>Manzana ${l.manzana}</td>
        <td>Lote ${l.numero}</td>
        <td>${l.area} m²</td>
        <td>${formatMoneda(l.precio * 0.9)}</td>
        <td><span class="badge badge-${l.estado}">${l.estado}</span></td>
        <td>${l.comprador || '<em>Sin Asignar</em>'}</td>
        <td><button class="btn btn-accent" style="padding: 4px 8px; font-size: 0.75rem;" onclick="abrirLoteEnMapa('${l.id}')">Ver Mapa</button></td>
      </tr>
    `;
  });
}

function abrirLoteEnMapa(id) {
  switchTab('mapa');
  setTimeout(() => { seleccionarLoteGeo(id); }, 300);
}

// --- MAPA LEAFLET ---
function initMap() {
  map = L.map('map').setView([7.9824, -75.1979], 18);

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 21, attribution: 'Esri Satellite & Habitar Proviviendas'
  }).addTo(map);

  renderPoligonosMapa();
  renderPostes();
}

function renderPoligonosMapa() {
  Object.keys(mapaCapas).forEach(k => map.removeLayer(mapaCapas[k]));
  mapaCapas = {};

  dbLotes.forEach(lote => {
    let color = '#10b981';
    if (lote.estado === 'reservado') color = '#f59e0b';
    if (lote.estado === 'vendido') color = '#ef4444';

    const poly = L.polygon(lote.coords, { color: color, fillColor: color, fillOpacity: 0.5, weight: 2 }).addTo(map);
    poly.bindTooltip(`<b>MZ ${lote.manzana} - Lote ${lote.numero}</b><br>${lote.estado.toUpperCase()}`);
    poly.on('click', () => seleccionarLoteGeo(lote.id));
    mapaCapas[lote.id] = poly;
  });
}

function renderPostes() {
  const iconPoste = L.divIcon({
    className: 'custom-div-icon',
    html: "<div style='background:#eab308; width:20px; height:20px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:white; font-size:10px; box-shadow:0 0 4px black;'><i class='fa-solid fa-bolt'></i></div>",
    iconSize: [20, 20], iconAnchor: [10, 10]
  });

  postesLuz.forEach(p => {
    L.marker([p.lat, p.lng], { icon: iconPoste }).addTo(map).bindPopup(`<b>${p.label}</b>`);
  });
}

function seleccionarLoteGeo(id) {
  loteSeleccionado = dbLotes.find(l => l.id === id);
  if (!loteSeleccionado) return;

  document.getElementById('map-prompt-select').style.display = 'none';
  document.getElementById('map-lote-info').style.display = 'block';

  document.getElementById('lote-codigo-title').innerText = `Manzana ${loteSeleccionado.manzana} - Lote ${loteSeleccionado.numero}`;
  document.getElementById('map-lote-area').innerText = `${loteSeleccionado.area} m²`;
  document.getElementById('map-lote-poste').innerText = loteSeleccionado.poste;

  const badge = document.getElementById('lote-estado-badge');
  badge.className = `badge badge-${loteSeleccionado.estado}`;
  badge.innerText = loteSeleccionado.estado;

  // Cálculo Financiero
  const p = loteSeleccionado.precio;
  document.getElementById('p-pronto').innerText = formatMoneda(p * 0.90);
  document.getElementById('p-2m').innerText = formatMoneda(p);
  document.getElementById('p-4m').innerText = formatMoneda(p * 1.05);
  document.getElementById('p-8m').innerText = formatMoneda(p * 1.10);

  // Formulario Ingeniero
  document.getElementById('ing-select-estado').value = loteSeleccionado.estado;
  document.getElementById('ing-input-cliente').value = loteSeleccionado.comprador || '';

  map.fitBounds(mapaCapas[id].getBounds(), { padding: [40, 40] });
}

// --- ACCIONES DE USUARIO ---
function guardarCambiosIngeniero() {
  if (!loteSeleccionado) return;
  loteSeleccionado.estado = document.getElementById('ing-select-estado').value;
  loteSeleccionado.comprador = document.getElementById('ing-input-cliente').value;

  guardarBD();
  renderPoligonosMapa();
  seleccionarLoteGeo(loteSeleccionado.id);
  alert('Lote actualizado exitosamente.');
}

function contactarWhatsApp() {
  if (!loteSeleccionado) return;
  const telefonoAsesor = "573000000000"; // Reemplazar con el número de ventas
  const msj = `Hola, estoy interesado en apartar el lote Manzana ${loteSeleccionado.manzana} - Lote ${loteSeleccionado.numero} de ${loteSeleccionado.area} m². Vi su ubicación en la plataforma Habitar GEO.`;
  window.open(`https://wa.me/${telefonoAsesor}?text=${encodeURIComponent(msj)}`, '_blank');
}

function formatMoneda(val) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);
}