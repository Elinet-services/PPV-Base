// Vrátí pole záznamů včetně row indexu (pro editaci)
function getRecords() {
  log('getRecords---')
  const result = [];
  try {
    const rows = sheetDocuments.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) { // preskoc hlavicku
      const r = rows[i];
      result.push({
        row: i + 1, // skutečné číslo řádku v sheet (1-based)
        fileId: r[1] || '',
        filename: r[2] || '',
        docName: r[3] || '',
        dateInserted: dateToString(r[4], g_dateTimeFormat) || '',
        description: r[5] || '',
        published: !!r[6]
      });
    }
  } catch (e) {
    log('getRecords error: ' + e.toString());
  }
  return JSON.stringify(result);
}

function createFile(blob)
{
  //  return; //  TODO odkomentovat
  try {
    const newFile = DriveApp.getFolderById(getSetting('documentFolderId')).createFile(blob);
    newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return newFile.getId();
  } catch (e) {
    log('CreateFile error: ' + e.toString());
    throw new Error('Chyba při ukládání souboru do Drive: ' + e.message);
  }
}

// Uloží nový soubor nebo aktualizuje existující (přepis obsahu pokud je fileBase64 přítomen)
function saveRecord(payload) {
  // payload: { row (optional), fileBase64 (opt), filename, mimeType, docName, description, published }
  Logger.log('SaveRecord-- Id: %s, name: %s, mime: %s',payload.fileId, payload.filename, payload.mimeType);
  
  let fileId = payload.fileId || '';

  // pokud při editaci došlo k dodání souboru -> pokud existuje fileId, přepiš; jinak vytvoř nový
  if (payload.fileBase64 && payload.filename) {
    const blob = Utilities.newBlob(Utilities.base64Decode(payload.fileBase64), payload.mimeType || 'application/octet-stream', payload.filename);
    if (fileId) {
      try {
        const file = DriveApp.getFileById(fileId);
        // přepiš obsah a jméno
        file.setContent(blob.getBytes());
        file.setName(payload.filename);
      } catch (e) {
        // pokud fileId neplatí, vytvoř nový
        fileId = createFile(blob);
      }
    } else {
      fileId = createFile(blob);
    }
  }

  // připrav hodnoty pro uložení do sheet
  const rowValues = [
    '', // placeholder row kolona (naplníme později)
    fileId,
    payload.filename || '',
    payload.docName || '',
    new Date(),
    payload.description || '',
    payload.published ? 'TRUE' : ''
  ];

  if (payload.row) {
    // aktualizace existujícího řádku
    const row = payload.row;
    sheetDocuments.getRange(row, 2, 1, rowValues.length - 1).setValues([rowValues.slice(1)]); // sloupce od fileId (col 2)
    return { ok: true, row: row, fileId: fileId, downloadUrl: fileId ? `https://drive.google.com/uc?export=download&id=${fileId}` : '' };
  } else {
    // novy radek
    const appendRow = [ (sheetDocuments.getLastRow()+1).toString()].concat(rowValues.slice(1)); // volitelne ukladame cislo radku jako sloupec 1
    sheetDocuments.appendRow(appendRow);
    const newRowNumber = sheetDocuments.getLastRow();
    // nastaveme prvni sloupec 'row' na cislo radku
    sheetDocuments.getRange(newRowNumber, 1).setValue(newRowNumber);
    return { ok: true, row: newRowNumber, fileId: fileId, downloadUrl: fileId ? `https://drive.google.com/uc?export=download&id=${fileId}` : '' };
  }
}

// Aktualizuje jen metadata (bez uploadu souboru)
function updateRecordMetadata(payload) {
  // payload: { row, docName, description, published }
  const row = payload.row;
  if (!row) return { ok:false, error: 'Chybí row' };
  sheetDocuments.getRange(row, 4).setValue(payload.docName || ''); // docName col 4
  sheetDocuments.getRange(row, 6).setValue(payload.description || ''); // description col 6
  sheetDocuments.getRange(row, 7).setValue(payload.published ? 'TRUE' : '');
  return { ok: true };
}

// Vrací podrobnosti jednoho záznamu
function getRecord(row) {
  log('getRecord--' + row);
  const r = sheetDocuments.getRange(row, 1, 1, sheetDocuments.getLastColumn()).getValues()[0];
  return JSON.stringify(
    {
      row: row,
      fileId: r[1] || '',
      filename: r[2] || '',
      docName: r[3] || '',
      dateInserted: dateToString(r[4], g_dateTimeFormat) || '',
      description: r[5] || '',
      published: !!r[6]
    }
  );
}
