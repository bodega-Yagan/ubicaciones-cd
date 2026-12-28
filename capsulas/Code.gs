// Cápsulas CD Yagan: recibe el avance de los operarios desde el portal
// y lo escribe en la planilla "Cápsulas CD Yagan – Avance operarios".
// Hoja Avance: una fila por operario, identificado por su RUT (se actualiza sola).
// Hoja Registro: cada registro, prueba rendida y diploma descargado.

const COL_DATOS = 13; // columna M: datos para recuperar el avance en otro celular

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d.rut) return ContentService.createTextOutput('sin rut');
    const ss = SpreadsheetApp.getActive();
    const ahora = new Date();
    const operario = ((d.nombres || '') + ' ' + (d.apellidos || '')).trim();

    if (d.evento === 'registro' || d.evento === 'prueba' || d.evento === 'diploma') {
      const evento = { registro: 'Ingreso al portal', prueba: 'Prueba', diploma: 'Diploma descargado' }[d.evento];
      ss.getSheetByName('Registro').appendRow([
        ahora, d.rut, operario, evento,
        d.capsula || '',
        d.pct === undefined ? '' : d.pct,
        d.aprobado === undefined ? '' : (d.aprobado ? 'Sí' : 'No')
      ]);
    }

    const av = ss.getSheetByName('Avance');
    const fila = filaDe_(av, d.rut);
    const nueva = fila > av.getLastRow();
    const registrado = nueva ? ahora : av.getRange(fila, 11).getValue();
    const es = d.estado || {};
    av.getRange(fila, 1, 1, COL_DATOS).setValues([[
      d.rut, d.nombres || '', d.apellidos || '',
      es.embalaje || '—', es.contenedor || '—', es.seguridad || '—', es.picking || '—', es.conteo || '—',
      (d.completas || 0) + ' de 5',
      d.diploma || '—',
      registrado,
      ahora,
      JSON.stringify({ visto: d.visto || {}, resultados: d.resultados || {}, diploma: d.diploma || '' })
    ]]);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

// El portal pide el avance guardado de un RUT para seguir en otro celular.
function doGet(e) {
  const rut = e && e.parameter && e.parameter.rut;
  let out = { ok: true, datos: null };
  if (rut) {
    const av = SpreadsheetApp.getActive().getSheetByName('Avance');
    const fila = filaDe_(av, rut);
    if (fila <= av.getLastRow()) {
      try { out.datos = JSON.parse(av.getRange(fila, COL_DATOS).getValue() || 'null'); } catch (err) {}
    }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function filaDe_(av, rut) {
  const ultima = av.getLastRow();
  if (ultima > 1) {
    const ruts = av.getRange(2, 1, ultima - 1, 1).getValues().map(r => String(r[0]));
    const i = ruts.indexOf(String(rut));
    if (i >= 0) return i + 2;
  }
  return ultima + 1;
}
