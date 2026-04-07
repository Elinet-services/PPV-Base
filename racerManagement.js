// Parse user JSON and return race-specific payload.
function parseUserData(jsonString, raceCode) {
  try {
    const parsed = JSON.parse(jsonString);
    return parsed && parsed[raceCode] ? parsed[raceCode] : null;
  } catch (e) {
    Logger.log(`Chyba pri nacitani dat: ${e}`);
    return null;
  }
}

// Pomocna funkce pro formatovani uzivatelskych dat.
function formatUser(user) {
  return {
    name: user.name || '',
    surname: user.surname || '',
    email: user.email || '',
    phone: user.phone || '',
    club: user.club || '',
    glider: user.glider || '',
    imatriculation: user.imatriculation || '',
    gliderClass: user.gliderClass || 'club',
    paymentDate: user.paymentDate ? formatDate(user.paymentDate) : '',
    amount: user.amount || 0,
    currency: user.currency || 'Kč',
    deviceType1: user.deviceType1 || '',
    deviceId1: user.deviceId1 || '',
    deviceType2: user.deviceType2 || '',
    deviceId2: user.deviceId2 || '',
    status: user.status || 'A',
    startCode: user.startCode || ''
  };
}

// Nacteni kompletniho seznamu zavodniku.
function getUserListManagement() {
  const lastRow = sheetUsers.getLastRow();
  if (lastRow < 2) {
    return [];
  }

  const currentRace = (getSetting('currentRace') || '').toString().toLowerCase();
  if (!currentRace) {
    Logger.log('getUserListManagement: currentRace is empty.');
    return [];
  }

  // Read email + parameters in a single range to minimize Sheets calls.
  const minCol = Math.min(C_COL_Email, C_COL_Parameters);
  const maxCol = Math.max(C_COL_Email, C_COL_Parameters);
  const width = maxCol - minCol + 1;
  const rows = sheetUsers.getRange(2, minCol, lastRow - 1, width).getValues();
  const emailOffset = C_COL_Email - minCol;
  const paramsOffset = C_COL_Parameters - minCol;

  const users = [];
  for (let i = 0; i < rows.length; i++) {
    const email = (rows[i][emailOffset] || '').toString();
    const paramsJson = rows[i][paramsOffset];
    if (!email || !paramsJson) {
      continue;
    }

    const raceUser = parseUserData(paramsJson, currentRace);
    if (!raceUser) {
      continue;
    }

    // Some legacy rows might not store email inside the race JSON; keep UI working either way.
    const normalized = { ...raceUser, email: raceUser.email || email };
    users.push(formatUser(normalized));
  }

  return users;
}

// Nacteni dat konkretniho zavodnika podle e-mailu.
function getUserDataManagement(email) {
  const userData = findUser(email, C_COL_Email);
  if (userData == null) {
    return null;
  }

  const currentRace = (getSetting('currentRace') || '').toString().toLowerCase();
  if (!currentRace) {
    return null;
  }

  const rowValues = userData.getValues()[0];
  const user = parseUserData(rowValues[C_COL_Parameters - 1], currentRace);
  if (!user) {
    return null;
  }

  return { ...formatUser(user), email: user.email || email };
}

// Aktualizace dat zavodnika.
function updateUserDataManagement(email, newData) {
  const userData = findUser(email, C_COL_Email);
  if (userData == null) {
    return false;
  }

  const currentRace = (getSetting('currentRace') || '').toString().toLowerCase();
  if (!currentRace) {
    return false;
  }

  const updatedData = {
    ...newData,
    paymentDate: newData.paymentDate
      ? new Date(newData.paymentDate).toISOString().split('T')[0]
      : ''
  };

  const rowValues = userData.getValues()[0];
  const userParameters = JSON.parse(rowValues[C_COL_Parameters - 1]);
  userParameters[currentRace] = { ...(userParameters[currentRace] || {}), ...updatedData };
  sheetUsers.getRange(userData.getRow(), C_COL_Parameters, 1, 1).setValue(JSON.stringify(userParameters));

  return true;
}

