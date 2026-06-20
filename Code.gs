/**
 * ============================================================
 * CALIFICADOR TKD — Backend (Google Apps Script)
 * ============================================================
 * Pega este código en el editor de Apps Script de tu Google Sheet
 * (Extensiones > Apps Script). Ver README.md para la guía completa
 * de configuración paso a paso.
 * ============================================================
 */

const SHEET_ALUMNOS = 'Alumnos';
const SHEET_CINTURONES = 'Cinturones';
const SHEET_CALIFICACIONES = 'Calificaciones';
const SHEET_ORDEN = 'Orden';
const SHEET_CALIFICADORES = 'Calificadores';

function getSS() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

// ============================================================
// ENTRY POINTS
// ============================================================

function doGet(e) {
  let result;
  try {
    const action = e.parameter.action;
    if (action === 'getAll') {
      result = getAllData();
    } else {
      result = { error: 'Acción GET no reconocida: ' + action };
    }
  } catch (err) {
    result = { error: err.message };
  }
  return jsonOutput(result);
}

function doPost(e) {
  let result;
  try {
    const body = JSON.parse(e.postData.contents);
    const action = body.action;
    const p = body.payload || {};
    switch (action) {
      case 'login': result = login(p); break;
      case 'saveAlumno': result = saveAlumno(p); break;
      case 'deleteAlumno': result = deleteAlumno(p); break;
      case 'saveCinturon': result = saveCinturon(p); break;
      case 'deleteCinturon': result = deleteCinturon(p); break;
      case 'saveCalificacionesBatch': result = saveCalificacionesBatch(p); break;
      case 'saveOrden': result = saveOrden(p); break;
      default: result = { error: 'Acción POST no reconocida: ' + action };
    }
  } catch (err) {
    result = { error: err.message };
  }
  return jsonOutput(result);
}

function jsonOutput(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// HELPERS DE HOJAS
// ============================================================

function getSheet(name) {
  const sheet = getSS().getSheetByName(name);
  if (!sheet) throw new Error('Falta la hoja "' + name + '" en el Google Sheet. Revisa el README.');
  return sheet;
}

function getHeaders(sheet) {
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
}

function colMap(sheet) {
  const headers = getHeaders(sheet);
  const map = {};
  headers.forEach((h, i) => { map[h] = i + 1; });
  return map;
}

function sheetToObjects(sheetName) {
  const sheet = getSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];
  return data.slice(1)
    .filter(r => r.some(c => c !== '' && c !== null))
    .map(r => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = r[i]; });
      return obj;
    });
}

function findRowById(sheet, id) {
  const headers = getHeaders(sheet);
  const idCol = headers.indexOf('ID');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][idCol]) === String(id)) return i + 1; // fila 1-indexed
  }
  return -1;
}

function genId(prefix) {
  return prefix + '-' + new Date().getTime() + '-' + Math.floor(Math.random() * 10000);
}

// ============================================================
// DATOS COMPLETOS
// ============================================================

function getAllData() {
  return {
    alumnos: sheetToObjects(SHEET_ALUMNOS),
    cinturones: sheetToObjects(SHEET_CINTURONES),
    calificaciones: sheetToObjects(SHEET_CALIFICACIONES),
    orden: sheetToObjects(SHEET_ORDEN),
  };
}

// ============================================================
// LOGIN
// ============================================================

function login(p) {
  const claveGuardada = PropertiesService.getScriptProperties().getProperty('CLAVE_ACCESO');
  if (!p.nombre || !String(p.nombre).trim()) {
    return { success: false, error: 'Debes ingresar tu nombre' };
  }
  if (!claveGuardada) {
    return { success: false, error: 'El administrador no ha configurado la clave de acceso (CLAVE_ACCESO) en Propiedades del script.' };
  }
  if (String(p.clave) !== String(claveGuardada)) {
    return { success: false, error: 'Clave incorrecta' };
  }
  try {
    const sheet = getSheet(SHEET_CALIFICADORES);
    sheet.appendRow([String(p.nombre).trim(), new Date()]);
  } catch (e) {
    // La hoja de Calificadores es opcional para el funcionamiento del login
  }
  return { success: true, nombre: String(p.nombre).trim() };
}

// ============================================================
// ALUMNOS
// ============================================================

function saveAlumno(p) {
  const sheet = getSheet(SHEET_ALUMNOS);
  const headers = getHeaders(sheet);
  const cm = colMap(sheet);
  let id = p.id;
  let rowNum = id ? findRowById(sheet, id) : -1;

  if (rowNum === -1) {
    id = genId('AL');
    const newRow = headers.map(h => {
      switch (h) {
        case 'ID': return id;
        case 'Nombre': return p.nombre || '';
        case 'Apellido': return p.apellido || '';
        case 'NumRegistro': return p.numRegistro || '';
        case 'CinturonID': return p.cinturonId || '';
        case 'TipoExamen': return p.tipoExamen || 'inferior';
        case 'Formas': return p.formas || 1;
        case 'FechaRegistro': return new Date();
        case 'Activo': return true;
        default: return '';
      }
    });
    sheet.appendRow(newRow);
  } else {
    if (p.nombre !== undefined) sheet.getRange(rowNum, cm['Nombre']).setValue(p.nombre);
    if (p.apellido !== undefined) sheet.getRange(rowNum, cm['Apellido']).setValue(p.apellido);
    if (p.numRegistro !== undefined) sheet.getRange(rowNum, cm['NumRegistro']).setValue(p.numRegistro);
    if (p.cinturonId !== undefined) sheet.getRange(rowNum, cm['CinturonID']).setValue(p.cinturonId);
    if (p.tipoExamen !== undefined) sheet.getRange(rowNum, cm['TipoExamen']).setValue(p.tipoExamen);
    if (p.formas !== undefined) sheet.getRange(rowNum, cm['Formas']).setValue(p.formas);
  }
  return { success: true, id: id };
}

function deleteAlumno(p) {
  const sheet = getSheet(SHEET_ALUMNOS);
  const cm = colMap(sheet);
  const rowNum = findRowById(sheet, p.id);
  if (rowNum > -1) sheet.getRange(rowNum, cm['Activo']).setValue(false);
  return { success: true };
}

// ============================================================
// CINTURONES
// ============================================================

function saveCinturon(p) {
  const sheet = getSheet(SHEET_CINTURONES);
  const cm = colMap(sheet);
  let id = p.id;
  let rowNum = id ? findRowById(sheet, id) : -1;

  if (rowNum === -1) {
    id = genId('CIN');
    sheet.appendRow([id, p.nombre || '', p.kup || 1, p.color || '#1F4B3F']);
  } else {
    if (p.nombre !== undefined) sheet.getRange(rowNum, cm['Nombre']).setValue(p.nombre);
    if (p.kup !== undefined) sheet.getRange(rowNum, cm['KUP']).setValue(p.kup);
    if (p.color !== undefined) sheet.getRange(rowNum, cm['Color']).setValue(p.color);
  }
  return { success: true, id: id };
}

function deleteCinturon(p) {
  const alumnos = sheetToObjects(SHEET_ALUMNOS);
  const enUso = alumnos.some(a => String(a.CinturonID) === String(p.id) && a.Activo !== false);
  if (enUso) {
    return { success: false, error: 'No se puede eliminar: hay alumnos activos con este cinturón. Reasígnalos primero.' };
  }
  const sheet = getSheet(SHEET_CINTURONES);
  const rowNum = findRowById(sheet, p.id);
  if (rowNum > -1) sheet.deleteRow(rowNum);
  return { success: true };
}

// ============================================================
// CALIFICACIONES
// ============================================================

function saveCalificacionUnica(p) {
  const sheet = getSheet(SHEET_CALIFICACIONES);
  const headers = getHeaders(sheet);
  const cm = colMap(sheet);
  const data = sheet.getDataRange().getValues();

  let rowNum = -1;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][cm['AlumnoID'] - 1]) === String(p.alumnoId) &&
        String(data[i][cm['Item'] - 1]) === String(p.item) &&
        String(data[i][cm['Calificador'] - 1]) === String(p.calificador)) {
      rowNum = i + 1;
      break;
    }
  }

  const now = new Date();
  if (rowNum === -1) {
    const id = genId('CAL');
    const newRow = headers.map(h => {
      switch (h) {
        case 'ID': return id;
        case 'AlumnoID': return p.alumnoId;
        case 'Item': return p.item;
        case 'Valor': return p.valor;
        case 'Calificador': return p.calificador;
        case 'Timestamp': return now;
        default: return '';
      }
    });
    sheet.appendRow(newRow);
  } else {
    sheet.getRange(rowNum, cm['Valor']).setValue(p.valor);
    sheet.getRange(rowNum, cm['Timestamp']).setValue(now);
  }
  return { success: true };
}

function saveCalificacionesBatch(p) {
  // p es un arreglo de {alumnoId, item, valor, calificador}
  const items = Array.isArray(p) ? p : [];
  items.forEach(item => saveCalificacionUnica(item));
  return { success: true, count: items.length };
}

// ============================================================
// ORDEN DE EVALUACIÓN
// ============================================================

function saveOrden(p) {
  // p es un arreglo de {area, posicion, nombre}
  const sheet = getSheet(SHEET_ORDEN);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 3).clearContent();
  }
  const items = Array.isArray(p) ? p : [];
  items.forEach((item, idx) => {
    sheet.getRange(idx + 2, 1, 1, 3).setValues([[item.area, item.posicion, item.nombre]]);
  });
  return { success: true };
}
