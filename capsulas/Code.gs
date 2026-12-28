// Cápsulas CD Yagan: recibe el avance de los operarios desde el portal
// y lo escribe en la planilla "Cápsulas CD Yagan – Avance operarios".
// Hoja Avance: una fila por operario (se actualiza sola).
// Hoja Registro: cada prueba rendida y cada diploma descargado.

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActive();
    const ahora = new Date();

    if (d.evento === 'prueba' || d.evento === 'diploma') {
      const reg = ss.getSheetByName('Registro');
      reg.appendRow([
        ahora,
        d.nombre || '',
        d.evento === 'prueba' ? 'Prueba' : 'Diploma descargado',
        d.capsula || '',
        d.pct === undefined ? '' : d.pct,
        d.aprobado === undefined ? '' : (d.aprobado ? 'Sí' : 'No'),
        d.dispositivo || ''
      ]);
    }

    const av = ss.getSheetByName('Avance');
    const ultima = av.getLastRow();
    let fila = -1;
    if (ultima > 1) {
      const ids = av.getRange(2, 10, ultima - 1, 1).getValues().map(r => r[0]);
      const i = ids.indexOf(d.dispositivo);
      if (i >= 0) fila = i + 2;
    }
    if (fila < 0) fila = ultima + 1;
    const es = d.estado || {};
    const nombre = d.nombre || (fila <= ultima ? av.getRange(fila, 1).getValue() : '');
    av.getRange(fila, 1, 1, 10).setValues([[
      nombre,
      es.embalaje || '—', es.contenedor || '—', es.seguridad || '—', es.picking || '—', es.conteo || '—',
      (d.completas || 0) + ' de 5',
      d.diploma || '—',
      ahora,
      d.dispositivo || ''
    ]]);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('Cápsulas CD Yagan: registro activo');
}
