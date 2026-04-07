function testCheckEmail() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "action": 'checkemail',
                  "email": "slajer@seznam.cz",
                  "language":"cs"
                })
              }
          };
  doPost(e);
}

function testRegistration() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2024',
                  "action": 'registration',
                  "name": "Jmenoooo",
                  "surname":"Prijmeniiii",
                  "email": "slajer@seznam.cz",
                  "phone": "+420 603808245",
                  "password": "passwordhashabcd0123",
                  "language":"cs"
                })
              }
          };

  doPost(e);
}

function testRegistrUser() {
  
  let e = {"postData": {
              "contents":JSON.stringify(
              {"domain":"ppvcup2026","name":"Jiří","surname":"Janda","email":"jiri.janda@elinet.cz","phone":"+420776684729","club":"Aeroklub Praha Letňany, z.s.","glider":"ASW 20-F","imatriculation":"OK-5274","startCode":"TT","gliderClass":"club","deviceType1":"OGN","deviceId1":"DDADE4","deviceType2":"ADS","deviceId2":"AAA","password":"xx","rePassword":"","source":"localhost","action":"registration","token":"1493c2c21bf6c07caa2bc5694b09d0917a8a020dfba7f0852bd8f88553e991af"})
              }
          };

  doPost(e);
}

//  pri registraci na zavod najdem email(uzivatele) a klikne Zapomenute heslo (obnova prihlaseni) - volani z Emailu, vraci seznam VSECH zavodu
function testRegistrationFromRegistration() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2024',
                  "action": 'registration',
                  "name": "Jmenoooo",
                  "surname":"Prijmeniiii",
                  "email": "slajer@seznam.cz",
                  "phone": "+420 603808245",
                  "password": "333heshpassword333",
                  "source": "registerForm", //  !!!!!!!!!!!!!!!!
                  "token":  "7bfd4811a421274bef76479d8b0508d44acbb3ab851e4a97dba061c091e75ba2",  //  !!!!!!!
                  "language":"cs"
                })
              }
          };

  doPost(e);
}

function testSubmitRegistration() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  //  "domain": 'ppvcup2024',
                  "action": 'registrationsubmit',
                  "token":  "38bff6ff8725b179573e1691444eaa96471625af04c9e56d083f2c852c10bb8c", //  token vygenerovany pri registraci (ulozen v resetPasswordHash)
                  "language":"cs"
                })
              }
          };

  doPost(e);
}

//  ------------------------------------------------------------------------------------
function testLoginUser() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2026',   //  optional (je li vyplneno, vraci jen udaje pro domenu)
                  "action": 'login',
                  "email":  "jiri.janda@elinet.cz",
                  "password": "8148a08397fc0fa3a132c607431b0f6b4f56e126f3d57acd920496b7a8d2f5bf",
                  "language":"cs"
                })
              }
          };
  doPost(e);
}
function testLoginUserAdmin() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "action": 'login',
                  "email":  "jjanda@csob.cz",
                  "password": "157be4441015cd23b2c972b30dc971667bcdaa0ea143f10bb39fa33f366c77a8",
                  "language":"cs"
                })
              }
          };
  doPost(e);
}

//  ------------------------------------------------------------------------------------
function testGetUserData() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2026',   //  optional (je li vyplneno, vraci jen udaje pro domenu)
                  "action": 'getUserData',
                  "token": "8d1d93f825acf3e9b2dbe8f72724499802d2593a4e277f86837fd55bfbdb2149",
                  "language":"cs"
                })
              }
          };
  doPost(e);
}

function testEditUser() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2024',
                  "action": 'edit',
                  "token":"9321f1a2c0b92daeb0c88b39ac21a80aace54e6249e60d073a4dd2a7c3a943da", //  token vygenerovany pri login - loginToken
                  "club": 'Karluv klubik',
                  "name": "Karlicek",
                  "surname": "Slaja",
                  "email":"slajer@seznam.czzzzzzzzzzzzz",
                  "phone": "+420 603808245",
                  "glider": "Boeing 737",
                  "language":"cs"
                })
              }
            };

  doPost(e);
}

function testNoteList() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "action": 'notelist',
                  "domain": 'ppvcup2024',
                  "token":"b9fafc4722c612be0636b7f4674a06f36c409c7a8c430f02a183368d8bf31443", //  token vygenerovany pri login - loginToken
                  "language":"cs"
                })
              }
            };

  doPost(e);
}

function testSaveNewNote() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2024',
                  "action": 'savenote',
                  "token":"59b4051ba97a98d8b85477a98db783fe767a4613f6e3d6929795a2f28a86df4f", //  token vygenerovany pri login - loginToken
                  "rowNr": 0,
                  "description": "novy titulek",
                  "published": true,
                  "message":"Zprava 1111 <H1>hhh</h1>",
                  "language":"cs"
                })
              }
            };

  doPost(e);
}

function testEditNote() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2024',
                  "action": 'savenote',
                  "token":"59b4051ba97a98d8b85477a98db783fe767a4613f6e3d6929795a2f28a86df4f", //  token vygenerovany pri login - loginToken
                  "rowNr": 8,
                  "published": true,
                  "description": "Editace poznamka",
                  "message":"Zprava 3333 <H1>hhh</h1>",
                  "language":"cs"
                })
              }
            };

  doPost(e);
}

function testLogoutUser() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "action": 'logout',
                  "token":"ae95d393ae92592dc44406d8095d3c32d13d34c0cadecb785d0f81860397f16f",
                  "language":"cs"
                })
              }
          };

  doPost(e);
}

//  ------------------------------------------------------------------------------------
function testForgotPassword() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2026',
                  "action": 'forgotpassword',
                  "email":"jiri.janda@elinet.cz",
                  "language":"cs"
                })
              }
          };

  doPost(e);
}
//  pokud pri registraci na zavod najdem email(uzivatele) a klikne Zapomenute heslo (obnova prihlaseni) - generuje email
function testForgotPasswordFromRegistration() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "domain": 'ppvcup2026',
                  "action": 'forgotpassword',
                  "email":  "jiri.janda@elinet.cz",
                  "source": "registerForm", //  !!!!!!!!!!!!!!!!
                  "language":"cs"
                })
              }
          };

  doPost(e);
}

function testChangePassword() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "action": 'changepassword',
                  "oldPassword":"157be4441015cd23b2c972b30dc971667bcdaa0ea143f10bb39fa33f366c77a8",
                  "password":"157be4441015cd23b2c972b30dc971667bcdaa0ea143f10bb39fa33f366c77a",
                  "token":"665408d40b33d97a0cf36f32a152eed7940ec0c11aa02c998d4d9f65aadf4cdb",
                  "language":"cs"
                })
              }
          };

  doPost(e);
}


function testResetPassword() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "action": 'resetpassword',
                  "password":"hasha123",
                  "token":"7bfd4811a421274bef76479d8b0508d44acbb3ab851e4a97dba061c091e75ba2", //  token vygenerovany pro reset hesla - resetPasswordHash
                  "language":"cs"
                })
              }
          };

  doPost(e);
}
//  pri registraci na zavod najdem email(uzivatele) a klikne Zapomenute heslo (obnova prihlaseni) - volani z Emailu, vraci seznam VSECH zavodu
function testResetPasswordFromRegistration() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "action": 'resetpassword',
                  "password":"hasha123",
                  "token":"7bfd4811a421274bef76479d8b0508d44acbb3ab851e4a97dba061c091e75ba2", //  token vygenerovany pro reset hesla - resetPasswordHash
                  "source": "registerForm", //  !!!!!!!!!!!!!!!!
                  "language":"cs"
                })
              }
          };

  doPost(e);
}

//
function testSaveDocument() {
  
  let e = {"postData": {
              "contents":JSON.stringify({
                  "action": 'savedocument',
                  "domain": 'ppvcup2026',
                  "token":"54c3d57641f3d51f1f13f03a795cb4574cf05d02069fc1b5b071fc5205a9cfc3", //  login token
                  "filename":"aaa.txt", 
                  "docName": "Dokument aaa",
                  "fileId":"", 
                  "fileBase64": "data:text/plain;base64,XFxDaGFybGVzTkFTXGhvbWVzXFNoYXJlXFNoYXJlDQpcXENoYXJsZXNOQVNcaG9tZQ==",
                  "row": null, 
                  "size": 49, 
                  "description": "popisek", 
                  "mimeType": "text/plain", 
                  "published": false,
                  "source": "unittest",
                  "language":"cs"
                })
              }
          };

  doPost(e);
}

function testRacerManagementReadUpdateReadFormat(email) {
  var report = {
    startedAt: new Date().toISOString(),
    pass: false
  };
  var row = null;
  var originalParametersJson = null;

  try {
    var raceCode = getSetting('currentRace');
    var targetEmail = email || getSampleUserEmailForRace_(raceCode);
    report.raceCode = raceCode;
    report.targetEmail = targetEmail || '';

    if (!targetEmail) {
      report.error = 'No user found for race ' + raceCode;
      return report;
    }

    var userData = findUser(targetEmail, C_COL_Email);
    if (userData == null) {
      report.error = 'User row not found: ' + targetEmail;
      return report;
    }

    row = userData.getRow();
    report.row = row;
    originalParametersJson = userData.getValues()[0][C_COL_Parameters - 1];

    var originalParameters = JSON.parse(originalParametersJson);
    var originalRaceData = originalParameters[raceCode] || {};
    var beforeRead = getUserDataManagement(targetEmail);
    if (!beforeRead) {
      report.error = 'getUserDataManagement returned null for ' + targetEmail;
      return report;
    }

    var updatePayload = buildManagementPayload_(beforeRead);
    report.payloadKeys = Object.keys(updatePayload).sort();

    report.updateReturned = updateUserDataManagement(targetEmail, updatePayload);

    var afterParametersJson = sheetUsers.getRange(row, C_COL_Parameters, 1, 1).getValue();
    var afterParameters = JSON.parse(afterParametersJson);
    var afterRaceData = afterParameters[raceCode] || {};
    var afterRead = getUserDataManagement(targetEmail);

    var topLevelKeysBefore = Object.keys(originalParameters).sort();
    var topLevelKeysAfter = Object.keys(afterParameters).sort();
    var raceKeysBefore = Object.keys(originalRaceData).sort();
    var raceKeysAfter = Object.keys(afterRaceData).sort();

    report.topLevelKeysUnchanged = JSON.stringify(topLevelKeysBefore) === JSON.stringify(topLevelKeysAfter);
    report.raceKeysRemoved = raceKeysBefore.filter(function (key) { return raceKeysAfter.indexOf(key) === -1; });
    report.raceKeysAdded = raceKeysAfter.filter(function (key) { return raceKeysBefore.indexOf(key) === -1; });
    report.readShapeBefore = getManagementReadShape_(beforeRead);
    report.readShapeAfter = getManagementReadShape_(afterRead);
    report.readShapeUnchanged = JSON.stringify(report.readShapeBefore) === JSON.stringify(report.readShapeAfter);

    report.pass = Boolean(report.updateReturned) &&
      report.topLevelKeysUnchanged &&
      report.raceKeysRemoved.length === 0 &&
      report.readShapeUnchanged;
  } catch (err) {
    report.error = formatErrorForTest_(err);
  } finally {
    if (row != null && originalParametersJson != null) {
      try {
        sheetUsers.getRange(row, C_COL_Parameters, 1, 1).setValue(originalParametersJson);
        report.restoredOriginalRow = true;
      } catch (restoreErr) {
        report.restoredOriginalRow = false;
        report.restoreError = formatErrorForTest_(restoreErr);
      }
    } else {
      report.restoredOriginalRow = false;
    }
    report.finishedAt = new Date().toISOString();
    Logger.log(JSON.stringify(report));
  }

  return report;
}

function getSampleUserEmailForRace_(raceCode) {
  var lastRow = sheetUsers.getLastRow();
  if (lastRow < 2) {
    return '';
  }

  var data = sheetUsers.getRange(2, C_COL_Parameters, lastRow - 1, 1).getValues();
  for (var i = 0; i < data.length; i++) {
    try {
      var parsed = JSON.parse(data[i][0]);
      var raceData = parsed[raceCode];
      if (raceData && raceData.email) {
        return raceData.email;
      }
    } catch (e) {
      // Ignore malformed rows for this test helper.
    }
  }
  return '';
}

function buildManagementPayload_(user) {
  return {
    name: user.name || '',
    surname: user.surname || '',
    phone: user.phone || '',
    club: user.club || '',
    glider: user.glider || '',
    imatriculation: user.imatriculation || '',
    gliderClass: user.gliderClass || 'club',
    paymentDate: user.paymentDate || '',
    amount: user.amount || 0,
    currency: user.currency || '',
    deviceType1: user.deviceType1 || '',
    deviceId1: user.deviceId1 || '',
    deviceType2: user.deviceType2 || '',
    deviceId2: user.deviceId2 || '',
    status: user.status || 'A'
  };
}

function getManagementReadShape_(user) {
  if (!user) {
    return { isNull: true };
  }

  return {
    keys: Object.keys(user).sort(),
    types: {
      name: typeof user.name,
      surname: typeof user.surname,
      email: typeof user.email,
      phone: typeof user.phone,
      club: typeof user.club,
      glider: typeof user.glider,
      imatriculation: typeof user.imatriculation,
      gliderClass: typeof user.gliderClass,
      paymentDate: typeof user.paymentDate,
      amount: typeof user.amount,
      currency: typeof user.currency,
      deviceType1: typeof user.deviceType1,
      deviceId1: typeof user.deviceId1,
      deviceType2: typeof user.deviceType2,
      deviceId2: typeof user.deviceId2,
      status: typeof user.status
    }
  };
}

function formatErrorForTest_(err) {
  if (!err) {
    return 'Unknown error';
  }

  if (err.message) {
    return err.message;
  }

  try {
    return JSON.stringify(err);
  } catch (e) {
    return String(err);
  }
}

// -----------------------------------------------------------------------------
// Diagnostics for racer management list rendering (server-side).
// Run these from the Apps Script editor (GAS) to see what the backend returns.

function testGetUserListManagement() {
  var report = {
    startedAt: new Date().toISOString(),
    currentRace: String(getSetting('currentRace') || ''),
    count: 0,
    first: null,
    finishedAt: ''
  };

  try {
    var users = getUserListManagement();
    report.count = users ? users.length : 0;
    report.first = report.count > 0 ? users[0] : null;
  } catch (err) {
    report.error = formatErrorForTest_(err);
  } finally {
    report.finishedAt = new Date().toISOString();
    Logger.log(JSON.stringify(report));
  }

  return report;
}

function testGetUserListManagementDiagnostics() {
  var report = {
    startedAt: new Date().toISOString(),
    currentRace: String(getSetting('currentRace') || ''),
    lastRow: 0,
    counts: {
      totalRows: 0,
      emptyEmail: 0,
      emptyParams: 0,
      parseError: 0,
      missingRaceKey: 0,
      missingRaceEmail: 0,
      ok: 0
    },
    samples: {
      ok: [],
      parseError: []
    },
    functionResultCount: 0,
    finishedAt: ''
  };

  try {
    var currentRace = String(getSetting('currentRace') || '').toLowerCase().trim();
    report.currentRace = currentRace;

    var lastRow = sheetUsers.getLastRow();
    report.lastRow = lastRow;
    if (lastRow < 2) {
      report.error = 'Users sheet has no data rows.';
      return report;
    }

    var minCol = Math.min(C_COL_Email, C_COL_Parameters);
    var maxCol = Math.max(C_COL_Email, C_COL_Parameters);
    var width = maxCol - minCol + 1;
    var rows = sheetUsers.getRange(2, minCol, lastRow - 1, width).getValues();
    var emailOffset = C_COL_Email - minCol;
    var paramsOffset = C_COL_Parameters - minCol;

    report.counts.totalRows = rows.length;

    for (var i = 0; i < rows.length; i++) {
      var rowNr = i + 2;
      var email = (rows[i][emailOffset] || '').toString();
      var paramsJson = rows[i][paramsOffset];

      if (!email) {
        report.counts.emptyEmail++;
        continue;
      }
      if (!paramsJson) {
        report.counts.emptyParams++;
        continue;
      }

      var parsed = null;
      try {
        parsed = JSON.parse(paramsJson);
      } catch (e) {
        report.counts.parseError++;
        if (report.samples.parseError.length < 3) {
          report.samples.parseError.push({ row: rowNr, email: email, error: String(e) });
        }
        continue;
      }

      var raceData = parsed ? parsed[currentRace] : null;
      if (!raceData) {
        report.counts.missingRaceKey++;
        continue;
      }

      if (!raceData.email) {
        report.counts.missingRaceEmail++;
      }

      report.counts.ok++;
      if (report.samples.ok.length < 5) {
        report.samples.ok.push({
          row: rowNr,
          sheetEmail: email,
          raceEmail: raceData.email || '',
          raceKeys: Object.keys(raceData).sort()
        });
      }
    }

    try {
      var users = getUserListManagement();
      report.functionResultCount = users ? users.length : 0;
    } catch (innerErr) {
      report.functionResultError = formatErrorForTest_(innerErr);
    }
  } catch (err) {
    report.error = formatErrorForTest_(err);
  } finally {
    report.finishedAt = new Date().toISOString();
    Logger.log(JSON.stringify(report));
  }

  return report;
}
