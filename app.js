// ============================================================
// MODELO DE DATOS — áreas, ítems y pesos del examen
// ============================================================

const AREA_DEFINITIONS = {
  teoria: {
    label: 'Teoría',
    items: () => [
      { key: 'teoria_p1', label: 'Pregunta 1', max: 5 },
      { key: 'teoria_p2', label: 'Pregunta 2', max: 5 },
      { key: 'teoria_p3', label: 'Pregunta 3', max: 5 },
    ],
  },
  abertura_combos: {
    label: 'Abertura / Combos',
    items: (alumno) => esInferior(alumno)
      ? [
          { key: 'abertura_frontal', label: 'Abertura Frontal', max: 5 },
          { key: 'abertura_lateral', label: 'Abertura Lateral', max: 5 },
        ]
      : [
          { key: 'combo_1', label: 'Combo 1', max: 5 },
          { key: 'combo_2', label: 'Combo 2', max: 5 },
          { key: 'combo_3', label: 'Combo 3', max: 5 },
          { key: 'combo_4', label: 'Combo 4', max: 5 },
        ],
  },
  patadas: {
    label: 'Patadas',
    items: () => [1, 2, 3, 4, 5].map(n => ({ key: 'patada_' + n, label: 'Patada ' + n, max: 5 })),
  },
  poomsae: {
    label: 'Poomsae',
    items: (alumno) => {
      const f = Number(alumno.Formas) || 1;
      if (f === 1) return [{ key: 'poomsae_1', label: 'Forma 1', max: 30 }];
      if (f === 2) return [
        { key: 'poomsae_1', label: 'Forma 1', max: 15 },
        { key: 'poomsae_2', label: 'Forma 2', max: 15 },
      ];
      return [
        { key: 'poomsae_1', label: 'Forma 1', max: 10 },
        { key: 'poomsae_2', label: 'Forma 2', max: 10 },
        { key: 'poomsae_3', label: 'Forma 3', max: 10 },
      ];
    },
  },
  combate: {
    label: 'Combate',
    items: () => [{ key: 'combate', label: 'Combate', max: 20 }],
  },
};

const DEFAULT_ORDER = ['teoria', 'abertura_combos', 'patadas', 'poomsae', 'combate'];

const BELT_PRESETS = [
  '#FFFFFF', '#F2C229', '#E8821C', '#3C8A3C', '#2E6FB8',
  '#6A4C9C', '#6B4226', '#C0392B', '#2C2C2C', '#8E9B97',
  '#1F4B3F', '#B8862E',
];

function esInferior(alumno) { return alumno.TipoExamen === 'inferior'; }
function isActivo(alumno) {
  const a = alumno.Activo;
  return !(a === false || a === 'FALSE' || a === 'false' || a === 0 || a === 'FALSO');
}
function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

// ============================================================
// ESTADO GLOBAL
// ============================================================

const STATE = {
  nombre: localStorage.getItem('tkd_nombre') || null,
  alumnos: [],
  cinturones: [],
  calificaciones: [],
  orden: [],
  gradeIndex: {},
  currentView: 'home',
  calificar: { areaKey: null, focusKup: null, showAllGroups: false },
  sheet: { open: false, alumnoId: null, areaKey: null, mode: 'queue', dirty: false, draft: {} },
  alumnosFilter: '',
  editingAlumnoId: null,
  editingCinturonId: null,
};

// ============================================================
// HELPERS DOM / UI
// ============================================================

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function showLoading(show) { $('#loadingOverlay').classList.toggle('show', show); }

let toastTimer;
function toast(msg, type = '') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'toast show' + (type ? ' ' + type : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function icon(name) {
  const icons = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 19c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="8.5" r="2.6"/><path d="M16 13.2c2.6.4 4.5 2.3 4.5 5.3"/>',
    belt: '<path d="M4 12h3l1.5-3 2 6 1.5-3H21"/><circle cx="12" cy="12" r="9.5"/>',
    order: '<path d="M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>',
    trophy: '<path d="M8 4h8v4a4 4 0 0 1-8 0V4z"/><path d="M8 4H4v2a4 4 0 0 0 4 4M16 4h4v2a4 4 0 0 1-4 4"/><path d="M10 14v3M14 14v3M8 21h8M9 17h6v4H9z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pencil: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>',
    grip: '<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  };
  return `<svg viewBox="0 0 24 24">${icons[name] || ''}</svg>`;
}

// ============================================================
// AUTENTICACIÓN
// ============================================================

async function doLogin(nombre, clave) {
  showLoading(true);
  try {
    const res = await Api.login(nombre.trim(), clave);
    if (!res.success) { toast(res.error || 'Clave incorrecta', 'error'); return; }
    STATE.nombre = res.nombre;
    localStorage.setItem('tkd_nombre', res.nombre);
    $('#loginScreen').style.display = 'none';
    $('#app').style.display = 'flex';
    await loadAll();
    showView('home');
  } catch (err) {
    toast(err.message || 'No se pudo conectar', 'error');
  } finally {
    showLoading(false);
  }
}

function logout() {
  localStorage.removeItem('tkd_nombre');
  location.reload();
}

// ============================================================
// CARGA DE DATOS
// ============================================================

async function loadAll() {
  showLoading(true);
  try {
    const data = await Api.getAllData();
    STATE.alumnos = data.alumnos || [];
    STATE.cinturones = data.cinturones || [];
    STATE.calificaciones = data.calificaciones || [];
    STATE.orden = (data.orden || []).slice().sort((a, b) => Number(a.Posicion) - Number(b.Posicion));

    if (STATE.orden.length === 0) {
      const defaults = DEFAULT_ORDER.map((key, i) => ({ area: key, posicion: i + 1, nombre: AREA_DEFINITIONS[key].label }));
      await Api.saveOrden(defaults);
      STATE.orden = defaults.map(d => ({ Area: d.area, Posicion: d.posicion, Nombre: d.nombre }));
    }

    rebuildGradeIndex();
    $('#topbarName').textContent = STATE.nombre;
  } catch (err) {
    toast(err.message || 'Error cargando datos', 'error');
  } finally {
    showLoading(false);
  }
}

function rebuildGradeIndex() {
  const idx = {};
  STATE.calificaciones.forEach(c => {
    const k = c.AlumnoID + '__' + c.Item;
    if (!idx[k]) idx[k] = [];
    idx[k].push({ valor: c.Valor, calificador: c.Calificador });
  });
  STATE.gradeIndex = idx;
}

// ============================================================
// HELPERS DE DATOS DERIVADOS
// ============================================================

function getCinturon(id) { return STATE.cinturones.find(c => String(c.ID) === String(id)); }
function getCinturonKup(id) { const c = getCinturon(id); return c ? Number(c.KUP) || 0 : 0; }
function getCinturonColor(id) { const c = getCinturon(id); return c ? c.Color : '#999'; }
function getCinturonNombre(id) { const c = getCinturon(id); return c ? c.Nombre : 'Sin cinturón'; }
function cinturonesOrdenados() { return STATE.cinturones.slice().sort((a, b) => Number(b.KUP) - Number(a.KUP)); }

function getOrderedAreas() {
  return STATE.orden.map(o => ({ key: o.Area, label: o.Nombre || (AREA_DEFINITIONS[o.Area] || {}).label || o.Area }));
}

function getCalifsForItem(alumnoId, item) { return STATE.gradeIndex[alumnoId + '__' + item] || []; }
function isItemSavedByMe(alumnoId, item) {
  return getCalifsForItem(alumnoId, item).some(e => e.calificador === STATE.nombre);
}
function getMyValueForItem(alumnoId, item) {
  const e = getCalifsForItem(alumnoId, item).find(e => e.calificador === STATE.nombre);
  return e ? e.valor : '';
}
function avgForItem(alumnoId, item) {
  const entries = getCalifsForItem(alumnoId, item)
    .map(e => Number(e.valor))
    .filter(v => !isNaN(v) && v > 0);
  if (entries.length === 0) return null;
  return entries.reduce((a, b) => a + b, 0) / entries.length;
}
function isAreaCompleteByMe(alumno, areaKey) {
  const items = AREA_DEFINITIONS[areaKey].items(alumno);
  return items.every(it => isItemSavedByMe(alumno.ID, it.key));
}
function allItemsForAlumno(alumno) {
  return DEFAULT_ORDER.flatMap(areaKey => AREA_DEFINITIONS[areaKey].items(alumno));
}
function computeFinalForAlumno(alumno) {
  const items = allItemsForAlumno(alumno);
  let total = 0, found = 0;
  items.forEach(it => {
    const avg = avgForItem(alumno.ID, it.key);
    if (avg != null) { total += avg; found++; }
  });
  let nota = total;
  if (alumno.TipoExamen === 'superior') nota = total * 0.9091;
  return { nota: round2(Math.min(nota, 100)), found, expected: items.length, rawTotal: round2(total) };
}

// ============================================================
// ROUTER
// ============================================================

function showView(name) {
  STATE.currentView = name;
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  $$('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  $('#fab').style.display = 'none';
  if (name === 'home') renderHome();
  if (name === 'calificar') renderCalificar();
  if (name === 'alumnos') renderAlumnos();
  if (name === 'cinturones') renderCinturones();
  if (name === 'orden') renderOrden();
  if (name === 'resultados') renderResultados();
  window.scrollTo(0, 0);
}

function goCalificarArea(areaKey) {
  STATE.calificar.areaKey = areaKey;
  STATE.calificar.focusKup = null;
  STATE.calificar.showAllGroups = false;
  showView('calificar');
}

// ============================================================
// VISTA: HOME
// ============================================================

function renderHome() {
  const activos = STATE.alumnos.filter(isActivo);
  const totalItems = activos.reduce((sum, a) => sum + allItemsForAlumno(a).length, 0);
  let gradedItems = 0;
  activos.forEach(a => allItemsForAlumno(a).forEach(it => { if (isItemSavedByMe(a.ID, it.key)) gradedItems++; }));
  const pct = totalItems ? Math.round((gradedItems / totalItems) * 100) : 0;

  $('#view-home').innerHTML = `
    <div class="home-hero">
      <div class="eyebrow" style="color:rgba(255,255,255,.75)">Hola, ${escapeHtml(STATE.nombre)}</div>
      <h1>Panel de calificación</h1>
      <p>${activos.length} alumno(s) activos registrados para examen.</p>
      <div class="home-stats">
        <div class="home-stat"><div class="v">${activos.length}</div><div class="l">Alumnos</div></div>
        <div class="home-stat"><div class="v">${pct}%</div><div class="l">Tu avance</div></div>
        <div class="home-stat"><div class="v">${STATE.cinturones.length}</div><div class="l">Cinturones</div></div>
      </div>
    </div>
    <div class="home-grid">
      <button class="home-tile" data-go="calificar"><div class="ic">${icon('target')}</div><strong>Calificar</strong><span>Evaluar por área, en cola</span></button>
      <button class="home-tile" data-go="alumnos"><div class="ic">${icon('users')}</div><strong>Alumnos</strong><span>Agregar y editar</span></button>
      <button class="home-tile" data-go="cinturones"><div class="ic">${icon('belt')}</div><strong>Cinturones</strong><span>KUP y colores</span></button>
      <button class="home-tile" data-go="orden"><div class="ic">${icon('order')}</div><strong>Orden</strong><span>Arrastra para cambiar</span></button>
      <button class="home-tile" data-go="resultados"><div class="ic">${icon('trophy')}</div><strong>Resultados</strong><span>Notas finales</span></button>
    </div>
  `;
  $$('#view-home [data-go]').forEach(b => b.addEventListener('click', () => showView(b.dataset.go)));
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ============================================================
// VISTA: CALIFICAR (cola por área, agrupada por KUP descendente)
// ============================================================

function renderCalificar() {
  const areas = getOrderedAreas();
  if (!STATE.calificar.areaKey) STATE.calificar.areaKey = areas[0] ? areas[0].key : 'teoria';
  const areaKey = STATE.calificar.areaKey;
  const activos = STATE.alumnos.filter(isActivo);

  const pendientes = activos.filter(a => !isAreaCompleteByMe(a, areaKey));

  const groups = {};
  pendientes.forEach(a => {
    const kup = getCinturonKup(a.CinturonID);
    if (!groups[kup]) groups[kup] = [];
    groups[kup].push(a);
  });
  const kupsPendientes = Object.keys(groups).map(Number).sort((a, b) => b - a);
  const focusKup = (STATE.calificar.focusKup != null && groups[STATE.calificar.focusKup]) ? STATE.calificar.focusKup : kupsPendientes[0];

  const stepsHtml = areas.map((a, i) => `
    <button class="step-pill ${a.key === areaKey ? 'active' : ''}" data-area="${a.key}">
      <span class="n">${i + 1}</span>${escapeHtml(a.label)}
    </button>`).join('');

  let bodyHtml = '';
  if (kupsPendientes.length === 0) {
    bodyHtml = `
      <div class="empty-state">
        <div class="ic">${icon('check')}</div>
        <strong>¡Área completa!</strong>
        <p>Ya calificaste "${escapeHtml((AREA_DEFINITIONS[areaKey] || {}).label || areaKey)}" para todos los alumnos activos.</p>
      </div>`;
  } else {
    const cinturonInfo = getCinturonNombreByKup(focusKup);
    const cards = groups[focusKup].map(a => studentCardHtml(a, areaKey)).join('');
    const otherGroups = kupsPendientes.filter(k => k !== focusKup);
    bodyHtml = `
      <div class="queue-meta">
        <div class="label">Grupo actual: <b>KUP ${focusKup}</b> — ${escapeHtml(cinturonInfo)} <span class="num">(${groups[focusKup].length} pendiente${groups[focusKup].length === 1 ? '' : 's'})</span></div>
      </div>
      <div class="student-grid">${cards}</div>
      ${otherGroups.length ? `
        <button class="group-toggle" id="toggleGroups">
          ${icon('chevDown')} ${STATE.calificar.showAllGroups ? 'Ocultar' : 'Ver'} otros grupos pendientes (${otherGroups.length})
        </button>
        <div id="otherGroupsWrap" style="display:${STATE.calificar.showAllGroups ? 'block' : 'none'}">
          ${otherGroups.map(k => `
            <div class="queue-meta" style="margin-top:6px;cursor:pointer" data-jump="${k}">
              <div class="label">KUP ${k} — ${escapeHtml(getCinturonNombreByKup(k))} <span class="num">(${groups[k].length})</span></div>
              <button class="btn btn-ghost btn-sm" data-jump="${k}">Ir aquí</button>
            </div>`).join('')}
        </div>` : ''}
    `;
  }

  $('#view-calificar').innerHTML = `
    <div class="section-head"><div><h2>Calificar</h2><p>Sigue el orden de evaluación o salta entre áreas.</p></div></div>
    <div class="steps-track">${stepsHtml}</div>
    ${bodyHtml}
  `;

  $$('#view-calificar .step-pill').forEach(p => p.addEventListener('click', () => {
    STATE.calificar.areaKey = p.dataset.area;
    STATE.calificar.focusKup = null;
    STATE.calificar.showAllGroups = false;
    renderCalificar();
  }));
  $$('#view-calificar .student-card').forEach(c => c.addEventListener('click', () => openSheet(c.dataset.id, areaKey, 'queue')));
  const toggleBtn = $('#toggleGroups');
  if (toggleBtn) toggleBtn.addEventListener('click', () => { STATE.calificar.showAllGroups = !STATE.calificar.showAllGroups; renderCalificar(); });
  $$('[data-jump]').forEach(el => el.addEventListener('click', () => { STATE.calificar.focusKup = Number(el.dataset.jump); STATE.calificar.showAllGroups = false; renderCalificar(); }));
}

function getCinturonNombreByKup(kup) {
  const c = STATE.cinturones.find(c => Number(c.KUP) === Number(kup));
  return c ? c.Nombre : ('KUP ' + kup);
}

function studentCardHtml(alumno, areaKey) {
  const color = getCinturonColor(alumno.CinturonID);
  const done = isAreaCompleteByMe(alumno, areaKey);
  return `
    <div class="student-card" style="--belt-color:${color}" data-id="${alumno.ID}">
      <div class="name">${escapeHtml(alumno.Nombre)} ${escapeHtml(alumno.Apellido)}</div>
      <div class="meta">#${escapeHtml(alumno.NumRegistro)} · ${escapeHtml(getCinturonNombre(alumno.CinturonID))}</div>
      <div class="tags">
        <span class="tag">${esInferior(alumno) ? 'Inferior' : 'Superior'}</span>
        <span class="tag ${done ? 'done' : 'pending'}">${done ? 'Listo' : 'Pendiente'}</span>
      </div>
    </div>`;
}

// ============================================================
// HOJA DE CALIFICACIÓN (bottom sheet)
// ============================================================

function openSheet(alumnoId, areaKey, mode) {
  STATE.sheet = { open: true, alumnoId: String(alumnoId), areaKey, mode, dirty: false, draft: {} };
  renderSheet();
  $('#sheetOverlay').classList.add('show');
  $('#gradingSheet').classList.add('show');
}

function closeSheet(force) {
  if (!force && STATE.sheet.dirty) {
    if (!confirm('Tienes cambios sin guardar. ¿Cerrar de todos modos?')) return;
  }
  STATE.sheet.open = false;
  $('#sheetOverlay').classList.remove('show');
  $('#gradingSheet').classList.remove('show');
}

function renderSheet() {
  const alumno = STATE.alumnos.find(a => String(a.ID) === STATE.sheet.alumnoId);
  if (!alumno) { closeSheet(true); return; }
  const areaKey = STATE.sheet.areaKey;
  const items = AREA_DEFINITIONS[areaKey].items(alumno);
  const areas = getOrderedAreas();

  const tabsHtml = areas.map((a, i) => `
    <button class="step-pill ${a.key === areaKey ? 'active' : ''}" data-sheet-area="${a.key}" style="padding:7px 11px 7px 8px">
      <span class="n">${i + 1}</span>${escapeHtml(a.label)}
    </button>`).join('');

  const rowsHtml = items.map(it => {
    const val = STATE.sheet.draft[it.key] !== undefined ? STATE.sheet.draft[it.key] : getMyValueForItem(alumno.ID, it.key);
    return `
      <div class="score-row">
        <div>
          <div class="si-label">${escapeHtml(it.label)}</div>
          <div class="si-max">máx ${it.max} pts</div>
        </div>
        <div class="score-input-group">
          <button class="stepper-btn" data-step="-0.5" data-key="${it.key}" data-max="${it.max}">−</button>
          <input class="score-input" type="number" inputmode="decimal" step="0.5" min="0" max="${it.max}"
                 data-key="${it.key}" data-max="${it.max}" value="${val}">
          <button class="stepper-btn" data-step="0.5" data-key="${it.key}" data-max="${it.max}">+</button>
        </div>
      </div>`;
  }).join('');

  $('#gradingSheet').innerHTML = `
    <div class="sheet-handle"></div>
    <div class="sheet-head">
      <div>
        <div class="student-name">${escapeHtml(alumno.Nombre)} ${escapeHtml(alumno.Apellido)}</div>
        <div class="student-meta">#${escapeHtml(alumno.NumRegistro)} · ${escapeHtml(getCinturonNombre(alumno.CinturonID))} · ${esInferior(alumno) ? 'Inferior' : 'Superior'} · ${alumno.Formas} forma(s)</div>
      </div>
      <button class="sheet-close" id="sheetCloseBtn">${icon('x')}</button>
    </div>
    <div class="steps-track" style="margin-top:8px">${tabsHtml}</div>
    <div id="sheetRows">${rowsHtml}</div>
    <div class="subtotal-bar">
      <span class="l">${escapeHtml(AREA_DEFINITIONS[areaKey].label)} — subtotal</span>
      <span class="v num" id="sheetSubtotal"></span>
    </div>
    <div class="sheet-actions">
      <button class="btn btn-ghost" id="sheetSaveOnly">Guardar</button>
      ${STATE.sheet.mode === 'queue'
        ? `<button class="btn btn-primary" id="sheetSaveNext">Guardar y siguiente</button>`
        : `<button class="btn btn-primary" id="sheetSaveClose">Guardar y cerrar</button>`}
    </div>
  `;
  updateSubtotal(items);

  $$('#gradingSheet .score-input').forEach(inp => inp.addEventListener('input', () => {
    let v = inp.value === '' ? '' : Math.max(0, Math.min(Number(inp.max), Number(inp.value)));
    STATE.sheet.draft[inp.dataset.key] = v;
    STATE.sheet.dirty = true;
    updateSubtotal(items);
  }));
  $$('#gradingSheet .stepper-btn').forEach(btn => btn.addEventListener('click', () => {
    const inp = $(`#gradingSheet .score-input[data-key="${btn.dataset.key}"]`);
    let cur = Number(inp.value) || 0;
    cur = Math.max(0, Math.min(Number(btn.dataset.max), cur + Number(btn.dataset.step)));
    inp.value = cur;
    STATE.sheet.draft[btn.dataset.key] = cur;
    STATE.sheet.dirty = true;
    updateSubtotal(items);
  }));
  $('#sheetCloseBtn').addEventListener('click', () => closeSheet(false));
  $$('#gradingSheet [data-sheet-area]').forEach(tab => tab.addEventListener('click', () => {
    if (STATE.sheet.dirty && !confirm('Tienes cambios sin guardar en esta área. ¿Cambiar de área de todos modos?')) return;
    STATE.sheet.areaKey = tab.dataset.sheetArea;
    STATE.sheet.draft = {};
    STATE.sheet.dirty = false;
    renderSheet();
  }));
  const saveOnly = $('#sheetSaveOnly');
  if (saveOnly) saveOnly.addEventListener('click', () => commitSheet('stay'));
  const saveNext = $('#sheetSaveNext');
  if (saveNext) saveNext.addEventListener('click', () => commitSheet('next'));
  const saveClose = $('#sheetSaveClose');
  if (saveClose) saveClose.addEventListener('click', () => commitSheet('close'));
}

function updateSubtotal(items) {
  const alumno = STATE.alumnos.find(a => String(a.ID) === STATE.sheet.alumnoId);
  let sum = 0, max = 0;
  items.forEach(it => {
    const v = STATE.sheet.draft[it.key] !== undefined ? STATE.sheet.draft[it.key] : getMyValueForItem(alumno.ID, it.key);
    sum += Number(v) || 0;
    max += it.max;
  });
  $('#sheetSubtotal').textContent = `${sum} / ${max} pts`;
}

async function commitSheet(after) {
  const alumno = STATE.alumnos.find(a => String(a.ID) === STATE.sheet.alumnoId);
  const areaKey = STATE.sheet.areaKey;
  const items = AREA_DEFINITIONS[areaKey].items(alumno);
  const payload = items.map(it => {
    const v = STATE.sheet.draft[it.key] !== undefined ? STATE.sheet.draft[it.key] : getMyValueForItem(alumno.ID, it.key);
    return { alumnoId: alumno.ID, item: it.key, valor: v === '' ? 0 : Number(v), calificador: STATE.nombre };
  });
  showLoading(true);
  try {
    await Api.saveCalificacionesBatch(payload);
    await loadAll();
    toast('Calificación guardada');
    STATE.sheet.dirty = false;

    if (after === 'close') { closeSheet(true); renderAlumnos(); }
    else if (after === 'stay') {
      STATE.sheet.draft = {};
      renderSheet();
    } else if (after === 'next') {
      const next = findNextPending(areaKey, alumno);
      if (next) {
        openSheet(next.ID, areaKey, 'queue');
      } else {
        closeSheet(true);
        renderCalificar();
      }
    }
  } catch (err) {
    toast(err.message || 'Error al guardar', 'error');
  } finally {
    showLoading(false);
  }
}

function findNextPending(areaKey, currentAlumno) {
  const activos = STATE.alumnos.filter(isActivo);
  const pendientes = activos.filter(a => !isAreaCompleteByMe(a, areaKey) && String(a.ID) !== String(currentAlumno.ID));
  if (pendientes.length === 0) return null;
  const curKup = getCinturonKup(currentAlumno.CinturonID);
  const sameKup = pendientes.filter(a => getCinturonKup(a.CinturonID) === curKup);
  if (sameKup.length) return sameKup[0];
  const sorted = pendientes.slice().sort((a, b) => getCinturonKup(b.CinturonID) - getCinturonKup(a.CinturonID));
  return sorted[0];
}

// ============================================================
// VISTA: ALUMNOS
// ============================================================

function renderAlumnos() {
  const term = STATE.alumnosFilter.trim().toLowerCase();
  const list = STATE.alumnos.filter(isActivo).filter(a => {
    if (!term) return true;
    return (a.Nombre + ' ' + a.Apellido + ' ' + a.NumRegistro).toLowerCase().includes(term);
  }).sort((a, b) => (a.Nombre + a.Apellido).localeCompare(b.Nombre + b.Apellido));

  const rows = list.map(a => {
    const final = computeFinalForAlumno(a);
    return `
    <div class="list-row">
      <div class="swatch" style="background:${getCinturonColor(a.CinturonID)}"></div>
      <div class="info">
        <div class="t1">${escapeHtml(a.Nombre)} ${escapeHtml(a.Apellido)}</div>
        <div class="t2">#${escapeHtml(a.NumRegistro)} · ${escapeHtml(getCinturonNombre(a.CinturonID))} · ${esInferior(a) ? 'Inferior' : 'Superior'} · ${final.found}/${final.expected} ítems</div>
      </div>
      <div class="actions">
        <button class="icon-btn gold" data-evaluar="${a.ID}" title="Evaluar">${icon('target')}</button>
        <button class="icon-btn" data-edit="${a.ID}" title="Editar">${icon('pencil')}</button>
        <button class="icon-btn danger" data-del="${a.ID}" title="Eliminar">${icon('trash')}</button>
      </div>
    </div>`;
  }).join('');

  $('#view-alumnos').innerHTML = `
    <div class="section-head"><div><h2>Alumnos</h2><p>${list.length} de ${STATE.alumnos.filter(isActivo).length} registrados</p></div></div>
    <div class="search-bar">
      <input type="text" id="alumnoSearch" placeholder="Buscar por nombre o número..." value="${escapeHtml(STATE.alumnosFilter)}">
    </div>
    ${list.length ? rows : `<div class="empty-state"><div class="ic">${icon('users')}</div><strong>Sin alumnos aún</strong><p>Toca el botón + para registrar el primero.</p></div>`}
    <div style="height:70px"></div>
  `;
  $('#fab').style.display = 'flex';
  $('#fab').onclick = () => openAlumnoModal(null);

  $('#alumnoSearch').addEventListener('input', (e) => { STATE.alumnosFilter = e.target.value; renderAlumnos(); });
  $$('#view-alumnos [data-edit]').forEach(b => b.addEventListener('click', () => openAlumnoModal(b.dataset.edit)));
  $$('#view-alumnos [data-del]').forEach(b => b.addEventListener('click', () => deleteAlumno(b.dataset.del)));
  $$('#view-alumnos [data-evaluar]').forEach(b => b.addEventListener('click', () => openEvaluarMenu(b.dataset.evaluar)));
}

function openEvaluarMenu(alumnoId) {
  const alumno = STATE.alumnos.find(a => String(a.ID) === String(alumnoId));
  const areas = getOrderedAreas();
  const firstPending = areas.find(a => !isAreaCompleteByMe(alumno, a.key)) || areas[0];
  openSheet(alumnoId, firstPending.key, 'manual');
}

function openAlumnoModal(id) {
  STATE.editingAlumnoId = id;
  const a = id ? STATE.alumnos.find(x => String(x.ID) === String(id)) : null;
  const cintOptions = cinturonesOrdenados().map(c => `<option value="${c.ID}" ${a && String(a.CinturonID) === String(c.ID) ? 'selected' : ''}>${escapeHtml(c.Nombre)} (KUP ${c.KUP})</option>`).join('');

  $('#modalBody').innerHTML = `
    <h3>${a ? 'Editar alumno' : 'Nuevo alumno'}</h3>
    <div class="field-row">
      <div class="field"><label>Nombre</label><input type="text" id="f_nombre" value="${a ? escapeHtml(a.Nombre) : ''}"></div>
      <div class="field"><label>Apellido</label><input type="text" id="f_apellido" value="${a ? escapeHtml(a.Apellido) : ''}"></div>
    </div>
    <div class="field"><label>Número de registro</label><input type="text" id="f_registro" value="${a ? escapeHtml(a.NumRegistro) : ''}"></div>
    <div class="field"><label>Cinturón al que va</label><select id="f_cinturon">${cintOptions || '<option value="">Crea un cinturón primero</option>'}</select></div>
    <div class="field-row">
      <div class="field">
        <label>Tipo de examen</label>
        <select id="f_tipo">
          <option value="inferior" ${a && a.TipoExamen === 'inferior' ? 'selected' : ''}>Inferior</option>
          <option value="superior" ${a && a.TipoExamen === 'superior' ? 'selected' : ''}>Superior</option>
        </select>
      </div>
      <div class="field">
        <label>Formas a presentar</label>
        <select id="f_formas">
          <option value="1" ${a && Number(a.Formas) === 1 ? 'selected' : ''}>1 forma</option>
          <option value="2" ${a && Number(a.Formas) === 2 ? 'selected' : ''}>2 formas</option>
          <option value="3" ${a && Number(a.Formas) === 3 ? 'selected' : ''}>3 formas</option>
        </select>
      </div>
    </div>
    <button class="btn btn-primary btn-block" id="saveAlumnoBtn">${a ? 'Guardar cambios' : 'Registrar alumno'}</button>
  `;
  $('#saveAlumnoBtn').addEventListener('click', saveAlumnoFromModal);
  openModal();
}

async function saveAlumnoFromModal() {
  const payload = {
    id: STATE.editingAlumnoId || undefined,
    nombre: $('#f_nombre').value.trim(),
    apellido: $('#f_apellido').value.trim(),
    numRegistro: $('#f_registro').value.trim(),
    cinturonId: $('#f_cinturon').value,
    tipoExamen: $('#f_tipo').value,
    formas: Number($('#f_formas').value),
  };
  if (!payload.nombre || !payload.apellido || !payload.cinturonId) {
    toast('Completa nombre, apellido y cinturón', 'error'); return;
  }
  showLoading(true);
  try {
    await Api.saveAlumno(payload);
    await loadAll();
    closeModal();
    toast('Alumno guardado');
    renderAlumnos();
  } catch (err) {
    toast(err.message || 'Error al guardar', 'error');
  } finally { showLoading(false); }
}

async function deleteAlumno(id) {
  if (!confirm('¿Eliminar este alumno? Sus calificaciones se conservarán pero ya no aparecerá en las listas.')) return;
  showLoading(true);
  try {
    await Api.deleteAlumno(id);
    await loadAll();
    toast('Alumno eliminado');
    renderAlumnos();
  } catch (err) {
    toast(err.message || 'Error al eliminar', 'error');
  } finally { showLoading(false); }
}

// ============================================================
// VISTA: CINTURONES
// ============================================================

function renderCinturones() {
  const list = cinturonesOrdenados();
  const rows = list.map(c => `
    <div class="list-row">
      <div class="swatch" style="background:${c.Color}"></div>
      <div class="info">
        <div class="t1">${escapeHtml(c.Nombre)}</div>
        <div class="t2">KUP ${c.KUP}</div>
      </div>
      <div class="actions">
        <button class="icon-btn" data-edit="${c.ID}">${icon('pencil')}</button>
        <button class="icon-btn danger" data-del="${c.ID}">${icon('trash')}</button>
      </div>
    </div>`).join('');

  $('#view-cinturones').innerHTML = `
    <div class="section-head"><div><h2>Cinturones</h2><p>Define el KUP (1 a 9) y color de cada cinturón.</p></div></div>
    ${list.length ? rows : `<div class="empty-state"><div class="ic">${icon('belt')}</div><strong>Sin cinturones</strong><p>Agrega el primero con el botón +.</p></div>`}
    <div style="height:70px"></div>
  `;
  $('#fab').style.display = 'flex';
  $('#fab').onclick = () => openCinturonModal(null);
  $$('#view-cinturones [data-edit]').forEach(b => b.addEventListener('click', () => openCinturonModal(b.dataset.edit)));
  $$('#view-cinturones [data-del]').forEach(b => b.addEventListener('click', () => deleteCinturon(b.dataset.del)));
}

function openCinturonModal(id) {
  STATE.editingCinturonId = id;
  const c = id ? STATE.cinturones.find(x => String(x.ID) === String(id)) : null;
  const kupOptions = Array.from({ length: 9 }, (_, i) => i + 1).map(n => `<option value="${n}" ${c && Number(c.KUP) === n ? 'selected' : ''}>KUP ${n}</option>`).join('');
  const swatches = BELT_PRESETS.map(hex => `<button type="button" class="${c && c.Color === hex ? 'picked' : ''}" style="background:${hex}" data-color="${hex}"></button>`).join('');

  $('#modalBody').innerHTML = `
    <h3>${c ? 'Editar cinturón' : 'Nuevo cinturón'}</h3>
    <div class="field"><label>Nombre del cinturón</label><input type="text" id="cf_nombre" placeholder="Ej: Amarillo Punta Verde" value="${c ? escapeHtml(c.Nombre) : ''}"></div>
    <div class="field"><label>KUP</label><select id="cf_kup">${kupOptions}</select></div>
    <div class="field">
      <label>Color</label>
      <div class="color-swatches" id="colorSwatches">${swatches}</div>
      <input type="color" id="cf_color" value="${c ? c.Color : '#1F4B3F'}" style="margin-top:10px;width:100%;height:42px;border-radius:8px;border:1.5px solid var(--border)">
    </div>
    <button class="btn btn-primary btn-block" id="saveCinturonBtn">${c ? 'Guardar cambios' : 'Crear cinturón'}</button>
  `;
  $$('#colorSwatches button').forEach(b => b.addEventListener('click', () => {
    $('#cf_color').value = b.dataset.color;
    $$('#colorSwatches button').forEach(x => x.classList.remove('picked'));
    b.classList.add('picked');
  }));
  $('#saveCinturonBtn').addEventListener('click', saveCinturonFromModal);
  openModal();
}

async function saveCinturonFromModal() {
  const payload = {
    id: STATE.editingCinturonId || undefined,
    nombre: $('#cf_nombre').value.trim(),
    kup: Number($('#cf_kup').value),
    color: $('#cf_color').value,
  };
  if (!payload.nombre) { toast('Ponle un nombre al cinturón', 'error'); return; }
  showLoading(true);
  try {
    await Api.saveCinturon(payload);
    await loadAll();
    closeModal();
    toast('Cinturón guardado');
    renderCinturones();
  } catch (err) {
    toast(err.message || 'Error al guardar', 'error');
  } finally { showLoading(false); }
}

async function deleteCinturon(id) {
  if (!confirm('¿Eliminar este cinturón?')) return;
  showLoading(true);
  try {
    const res = await Api.deleteCinturon(id);
    if (res.success === false) { toast(res.error, 'error'); return; }
    await loadAll();
    toast('Cinturón eliminado');
    renderCinturones();
  } catch (err) {
    toast(err.message || 'Error al eliminar', 'error');
  } finally { showLoading(false); }
}

// ============================================================
// VISTA: ORDEN (arrastrable)
// ============================================================

function renderOrden() {
  const areas = getOrderedAreas();
  $('#view-orden').innerHTML = `
    <div class="section-head"><div><h2>Orden de evaluación</h2><p>Mantén presionado el ícono de agarre y arrastra para reordenar.</p></div></div>
    <div class="orden-list" id="ordenList">
      ${areas.map((a, i) => `
        <div class="orden-item" data-area="${a.key}">
          <span class="grip">${icon('grip')}</span>
          <span class="num">${i + 1}</span>
          <span class="name">${escapeHtml(a.label)}</span>
        </div>`).join('')}
    </div>
  `;
  $('#fab').style.display = 'none';
  makeOrdenSortable();
}

function makeOrdenSortable() {
  const list = $('#ordenList');
  $$('.orden-item', list).forEach(item => {
    const grip = $('.grip', item);
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      item.classList.add('dragging');
      grip.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        const siblings = $$('.orden-item:not(.dragging)', list);
        const y = ev.clientY;
        let target = null;
        for (const sib of siblings) {
          const rect = sib.getBoundingClientRect();
          if (y < rect.top + rect.height / 2) { target = sib; break; }
        }
        if (target) list.insertBefore(item, target);
        else list.appendChild(item);
      };
      const onUp = () => {
        item.classList.remove('dragging');
        grip.releasePointerCapture(e.pointerId);
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        persistOrden();
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    });
  });
}

async function persistOrden() {
  const keys = $$('#ordenList .orden-item').map(el => el.dataset.area);
  $$('#ordenList .orden-item').forEach((el, i) => { $('.num', el).textContent = i + 1; });
  const payload = keys.map((key, i) => ({ area: key, posicion: i + 1, nombre: AREA_DEFINITIONS[key] ? AREA_DEFINITIONS[key].label : key }));
  try {
    await Api.saveOrden(payload);
    STATE.orden = payload.map(p => ({ Area: p.area, Posicion: p.posicion, Nombre: p.nombre }));
    toast('Orden actualizado');
  } catch (err) {
    toast(err.message || 'No se pudo guardar el orden', 'error');
  }
}

// ============================================================
// VISTA: RESULTADOS
// ============================================================

function renderResultados() {
  $('#fab').style.display = 'none';
  const activos = STATE.alumnos.filter(isActivo);
  const groups = {};
  activos.forEach(a => {
    const cid = a.CinturonID || 'sin';
    if (!groups[cid]) groups[cid] = [];
    groups[cid].push(a);
  });
  const cintOrder = Object.keys(groups).sort((a, b) => getCinturonKup(b) - getCinturonKup(a));

  if (cintOrder.length === 0) {
    $('#view-resultados').innerHTML = `<div class="section-head"><div><h2>Resultados</h2></div></div><div class="empty-state"><div class="ic">${icon('trophy')}</div><strong>Aún no hay resultados</strong><p>Registra alumnos y comienza a calificar.</p></div>`;
    return;
  }

  const groupsHtml = cintOrder.map(cid => {
    const studs = groups[cid].slice().sort((a, b) => {
      const fa = computeFinalForAlumno(a), fb = computeFinalForAlumno(b);
      return fb.found - fa.found;
    });
    const color = getCinturonColor(cid);
    const rows = studs.map(a => {
      const f = computeFinalForAlumno(a);
      const pct = f.expected ? Math.round((f.found / f.expected) * 100) : 0;
      return `
        <div class="result-row">
          <div class="ri">
            <div class="t1">${escapeHtml(a.Nombre)} ${escapeHtml(a.Apellido)}</div>
            <div class="t2">#${escapeHtml(a.NumRegistro)} · ${esInferior(a) ? 'Inferior' : 'Superior'} · ${f.found}/${f.expected} ítems calificados</div>
            <div class="progress-mini"><i style="width:${pct}%"></i></div>
          </div>
          <div class="score">
            <div class="num">${f.nota}</div>
            <div class="lbl">/ 100</div>
          </div>
        </div>`;
    }).join('');
    return `
      <div class="result-group">
        <div class="gh"><span class="sw" style="background:${color}"></span><h3>${escapeHtml(getCinturonNombre(cid))} · KUP ${getCinturonKup(cid)}</h3><span class="count">${studs.length} alumno(s)</span></div>
        ${rows}
      </div>`;
  }).join('');

  $('#view-resultados').innerHTML = `
    <div class="section-head"><div><h2>Resultados</h2><p>Agrupados por cinturón, ordenados por cantidad de calificaciones.</p></div></div>
    ${groupsHtml}
  `;
}

// ============================================================
// MODAL genérico
// ============================================================

function openModal() { $('#modalOverlay').classList.add('show'); }
function closeModal() { $('#modalOverlay').classList.remove('show'); }

// ============================================================
// INIT
// ============================================================

function initTabbar() {
  $$('.tabbar button').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));
}

document.addEventListener('DOMContentLoaded', async () => {
  initTabbar();
  $('#sheetOverlay').addEventListener('click', () => closeSheet(false));
  $('#modalOverlay').addEventListener('click', (e) => { if (e.target.id === 'modalOverlay') closeModal(); });
  $('#logoutBtn').addEventListener('click', logout);

  $('#loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nombre = $('#loginNombre').value;
    const clave = $('#loginClave').value;
    if (!nombre.trim() || !clave.trim()) { toast('Completa tu nombre y la clave', 'error'); return; }
    doLogin(nombre, clave);
  });

  if (STATE.nombre) {
    $('#loginScreen').style.display = 'none';
    $('#app').style.display = 'flex';
    $('#topbarName').textContent = STATE.nombre;
    await loadAll();
    showView('home');
  }
});
