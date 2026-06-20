// ============================================================
// API — comunicación con Google Apps Script
// ============================================================

const Api = {
  async get(action, params = {}) {
    const url = new URL(APPS_SCRIPT_URL);
    url.searchParams.set('action', action);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { method: 'GET' });
    if (!res.ok) throw new Error('Error de red (' + res.status + ')');
    const json = await res.json();
    if (json && json.error) throw new Error(json.error);
    return json;
  },

  async post(action, payload = {}) {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      // text/plain evita el preflight CORS (Apps Script no responde bien a OPTIONS)
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, payload }),
    });
    if (!res.ok) throw new Error('Error de red (' + res.status + ')');
    const json = await res.json();
    if (json && json.error) throw new Error(json.error);
    return json;
  },

  getAllData() { return this.get('getAll'); },
  login(nombre, clave) { return this.post('login', { nombre, clave }); },
  saveAlumno(data) { return this.post('saveAlumno', data); },
  deleteAlumno(id) { return this.post('deleteAlumno', { id }); },
  saveCinturon(data) { return this.post('saveCinturon', data); },
  deleteCinturon(id) { return this.post('deleteCinturon', { id }); },
  saveCalificacionesBatch(items) { return this.post('saveCalificacionesBatch', items); },
  saveOrden(orden) { return this.post('saveOrden', orden); },
};
