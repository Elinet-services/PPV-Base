function doPost(e) {
  let responseData = {};
  g_responseMessage = "";
  g_errorCode = "";

  try {
    if (e?.postData?.contents) {
      log(e.postData.contents);
      const rqParameter = checkValidActionDomain(JSON.parse(e.postData.contents));

      switch (rqParameter.action) {
        case "checkemail":
          responseData = checkEmail(rqParameter);
          break;
        case "registration":
          registerUser(rqParameter);
          break;
        case "registrationsubmit":
          submitRegistration(rqParameter);
          break;
        case "edit":
          editUser(rqParameter);
          break;
        case "notelist":
          responseData = JSON.stringify(getNoteListAdmin(rqParameter, true));
          break;
        case "savenote":
          saveNote(rqParameter);
          responseData = JSON.stringify(getNoteListAdmin(rqParameter, false));
          break;
       case "savedocument":
          responseData = saveDocument(rqParameter);
          break;
        case "login":
          responseData = loginUser(rqParameter);
          break;
        case "getuserdata":
          responseData = getUserData(rqParameter);
          break;
        case "logout":
          logoutUser(rqParameter);
          break;
        case "forgotpassword":
          forgotPassword(rqParameter);
          break;
        case "changepassword":
          changePassword(rqParameter);
          break;
        case "resetpassword":
          responseData = resetPassword(rqParameter);
          break;
        default:
          throwError("ActionNotImplemented", "ERR_INVALID_REQUEST");
      }
    } else {
      log('chybi contents')
      throwError("InvalidRequest", "ERR_INVALID_REQUEST");
    }
  } catch (error) {
    g_logMessage += "ERROR";
    g_errorCode = error.name;
    g_responseMessage = error.userException ? error.message : getText("CRITICAL_ERROR");
    g_logMessage += `:${error.message}`;
    log(error.name);
  }

  const response = {
    message: g_responseMessage,
    isError: g_errorCode.length > 0,
    responseData,
  };

  endMonitor(responseData);

  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON)  
}

//  ------------------------------------------------------------------------------------
//  kontrola existence emailu
function checkEmail(rqParameter)
{
  g_logMessage += 'CheckEmail-';

  let dataParams = checkAndGetParameters(rqParameter, {}, false);
  let userData = findUser(dataParams.userParameters.email, C_COL_Email);
  
  return {emailExists: (userData != null)}
} //  checkEmail

//  ------------------------------------------------------------------------------------
//  registrace uzivatele
function registerUser(rqParameter)
{
  g_logMessage += 'Register-';
  const registerToken = getHash();

  let userExist = false;
  let userLogged = false;
  let dataParams = checkAndGetParameters(rqParameter, {}, false);  //  zakladame usera s novymi parametry
  let userData;
  let parameters = {};

  const token = (rqParameter.token || '').toString();
  const source = (dataParams.userParameters.source || rqParameter.source || '').toString();

  // In "registerForm" flow, token is a reset/verification token (resetPasswordHash),
  // not a login session token (loginToken).
  if (token && source === 'registerForm') {
    userData = findUser(token, C_COL_ResetPasswordHash);
    if (userData == null) {
      throwError("InvalidRegisterToken", 'ERR_REGISTER_TOKEN_NOT_EXISTS');
    }

    const userValues = userData.getValues()[0];
    const tokenEmail = (userValues[C_COL_Email - 1] || '').toString().toLowerCase();
    const rqEmail = (dataParams.userParameters.email || '').toString().toLowerCase();
    if (tokenEmail && rqEmail && tokenEmail !== rqEmail) {
      throwError("InvalidRegisterToken", 'ERR_REGISTER_TOKEN_NOT_EXISTS');
    }

    // same timeout rules as resetpassword
    const resetAt = userValues[C_COL_ResetPasswordAt - 1];
    if (resetAt && new Date().valueOf() - new Date(resetAt).valueOf() > 60000 * getSetting('resetPasswordTimeout')) {
      throwError("ResetPwdExpired", 'RESET_PWD_EXPIRED');
    }
  } else if (token) { //  kontrola session (pokud je prihlasen)
    userLogged = true;
    userData = checkToken(token, rqParameter.action);
  } else {
    userData = findUser(dataParams.userParameters.email, C_COL_Email);
  }

  if (userData == null) {  //  uzivatel NENALEZEN, nebo jeste neni v domene
    g_logMessage += 'New-';
    dataParams.userParameters = { ...dataParams.userParameters, ...{staus: 'A'} };
    
    parameters[rqParameter.domain]= dataParams.userParameters;

    sheetUsers.appendRow([dataParams.userParameters.email,
                          JSON.stringify(parameters),
                          JSON.stringify(C_DEFAULT_RIGHTS),
                          null,           //  registeredAt
                          dataParams.userParameters.password,
                          registerToken,  //  resetPasswordHash
                          new Date()      //  resetPasswordAt
                          ]);

  } else {
    //  uzivatel NALEZEN
    userExist = true;
    let userValues = userData.getValues()[0];
    parameters = JSON.parse(userValues[C_COL_Parameters - 1]);

    if (parameters.hasOwnProperty(rqParameter.domain)) { //  uzivatel jiz zaregistrovan v domene

      throwError("DuplicitRegistration", 'ERR_REGISTER_RQ_EML_EXISTS');

    } else {
      //  pridani do nove domeny
      g_logMessage += 'NewDomain-';

      parameters[rqParameter.domain] = dataParams.userParameters;
/*
      if (getSource(dataParams).length > 0) {               //  registrace stavajiciho uzivatele s resetem hesla
        userData = findUser(rqParameter.token, C_COL_ResetPasswordHash);
        if (userData == null)
          throwError("InvalidRegisterToken", 'ERR_APPLICATION_TOKEN_NOT_EXISTS');

        sheetUsers.getRange(userData.getRow(), C_COL_PasswordHash, 1, 1).setValue(dataParams.userParameters.password);
        sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordAt, 1, 1).setValue('');
        sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordHash, 1, 1).setValue('');

      } else  */
//      if (!userLogged)  //  pro neprihlaseneho
//        sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordHash, 1, 1).setValue(registerToken);

      sheetUsers.getRange(userData.getRow(), C_COL_Parameters, 1, 1).setValue(JSON.stringify(parameters));
      if (userLogged)
        extendSession(userData.getRow());
      else {
        sheetUsers.getRange(userData.getRow(), C_COL_PasswordHash, 1, 1).setValue(dataParams.userParameters.password);
        // if we used a reset/verification token, clear it after successful registration
        if (token && source === 'registerForm') {
          sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordAt, 1, 1).setValue('');
          sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordHash, 1, 1).setValue('');
        }
      }
    }
  }
  
  g_logMessage += 'Added-';
/*
  if (getSource(dataParams).length > 0) {  //  registrace stavajiciho uzivatele s resetem hesla
    //  email DOKONCENA prihlaska
    sendEmailWithTemplate('EML_registerDone', dataParams.userParameters.email, getText('EML_REGISTER_SUBJECT'),
        [ { name: "parametersTable",  value: generateTemplateTable(dataParams.printParameters) },
          { name: "varSymbol",        value: dataParams.userParameters.phone.slice(-9)}   //  poslednich 9 znaku (lze max 10)
        ]
      );
    g_responseMessage = getText('APPLICATION_RQ_ACCEPTED');      
  } else { */
    //  email NOVA registrace
//    sendEmailWithTemplate(userLogged ? 'EML_register':'EML_registerEmlChk', //  pro prihlaseneho sablona bez overeni emailu
    sendEmailWithTemplate(userExist ? 'EML_register':'EML_registerEmlChk', //  pro prihlaseneho sablona bez overeni emailu
          dataParams.userParameters.email, getText('EML_REGISTER_SUBJECT'),
        [ { name: "parametersTable",  value: generateTemplateTable(dataParams.printParameters) },
          { name: "registerToken",    value: registerToken} ]
      );
    g_responseMessage = getText('REGISTER_RQ_ACCEPTED') + (userExist ? getText('REGISTER_RQ_CREATED_EXISTS') : getText('REGISTER_RQ_CREATED') );
//  }
  g_logMessage += 'Eml-OK';

} //  registerUser


//  ------------------------------------------------------------------------------------
//  potvrzeni registrace z eMailu
function submitRegistration(rqParameter)
{
  g_logMessage += 'SubmitRegister-';
  let dataParams = checkAndGetParameters(rqParameter, {}, false);  //  kontrola vyplnenych parametru

  let userData = findUser(rqParameter.token, C_COL_ResetPasswordHash);

  if (userData == null) {
    throwError("InvalidRegisterToken", 'ERR_REGISTER_TOKEN_NOT_EXISTS');
  } else {
    g_logMessage += 'UData-';
    let userValues = userData.getValues()[0];

    dataParams = checkAndGetParameters(rqParameter, JSON.parse(userValues[C_COL_Parameters - 1])[rqParameter.domain], true);

    sheetUsers.getRange(userData.getRow(), C_COL_RegisteredAt, 1, 1).setValue(new Date());
    sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordHash, 1, 1).setValue('');
    g_logMessage += 'Registered-';

    sendEmailWithTemplate('EML_registerDone', userValues[C_COL_Email - 1], getText('EML_REGISTER_SUBJECT'),
        [ { name: "parametersTable",  value: generateTemplateTable(dataParams.printParameters) },
          { name: "varSymbol",        value: dataParams.userParameters.phone.slice(-9)}   //  poslednich 9 znaku (lze max 10)
        ]
      );
    g_logMessage += 'Eml-OK';

    g_responseMessage = getText('REGISTER_PROCESSED');
  }  
} //  submitRegistration

//  ------------------------------------------------------------------------------------
//  registrace uzivatele
function editUser(rqParameter)
{
  g_logMessage += 'Edit-';
  let userData = checkToken(rqParameter.token, rqParameter.action);
  let parameters = JSON.parse(userData.getValues()[0][C_COL_Parameters - 1]);

  let dataParams = checkAndGetParameters(rqParameter, parameters[rqParameter.domain], false);
  parameters[rqParameter.domain] = dataParams.userParameters

  sheetUsers.getRange(userData.getRow(), C_COL_Parameters, 1, 1).setValue(JSON.stringify(parameters));
  extendSession(userData.getRow());

  g_logMessage += 'Edited-';
  //  odeslat email o zmene parametru
  sendEmailWithTemplate('EML_editUser', parameters[rqParameter.domain].email, getText('EML_EDIT_SUBJECT'),
      [ { name: "parametersTable",  value: generateTemplateTable(dataParams.printParameters) } ]
    );

  g_logMessage += 'Eml-OK';

  g_responseMessage = getText('EDIT_RQ_ACCEPTED');
} //  editUser

//  -------------------------------------------
function getNoteListAdmin (rqParameter, checkLogin)
{
  g_logMessage  += 'NotesAdmin-';
  //  kontrola prihlaseni
  if (checkLogin) {
    let userData = checkToken(rqParameter.token, rqParameter.action);
    extendSession(userData.getRow());
  }

  const data = sheetNotes.getRange(1, 1, sheetNotes.getLastRow(), 7).getDisplayValues();
  const headers = data.shift();                         //  hlavicka, seznam sloupcu
  let notesArray = data.map(r => {
    let obj = {};
    headers.forEach((h, i) => {
      obj[h] = r[i];
    });
    return obj;
  })

  return {notesArray};
} //  getNoteListAdmin


//  ------------------------------------------------------------------------------------
//  ulozeni poznamky
function saveNote(rqParameter)
{
  g_logMessage += 'SaveNote-';
  let userData = checkToken(rqParameter.token, rqParameter.action);
  let noteParams = checkAndGetParameters(rqParameter, {}, false);
  extendSession(userData.getRow());

  if (noteParams.userParameters.rowNr == 0) { //  new note
    g_logMessage += 'New-';

    // další fyzický řádek v listu (1 = hlavička, data začínají od 2)
    const nextRow = sheetNotes.getLastRow() + 1;

    // číslování rowNr: 1 pro první datový řádek, proto -1 (hlavička)
    const nextRowNr = nextRow - 1;

    // zapíšeme rowNr do sloupce A + zbytek dat do B–E
    sheetNotes.getRange(nextRow, 1, 1, 5)
              .setValues([[
                nextRowNr,
                new Date(),
                noteParams.userParameters.published,
                noteParams.userParameters.description,
                noteParams.userParameters.message
              ]]);

  } else {
    g_logMessage += 'Edit-';
    let row = sheetNotes.getRange((noteParams.userParameters.rowNr * 1) + 1, 1, 1, 1).getValues()[0][0] * 1;
    if (row == noteParams.userParameters.rowNr)
      sheetNotes.getRange(row + 1, 3, 1, 3)
                .setValues([[noteParams.userParameters.published, noteParams.userParameters.description, noteParams.userParameters.message]]);
    else
      throwError("InvaliNoteRow", 'ERR_NOTE_ROW_NOTEXISTSTS');
  }

  g_logMessage += 'OK';
  g_responseMessage = getText('EDITNOTE_RQ_ACCEPTED');
} //  saveNote


//  ------------------------------------------------------------------------------------
//  prihlaseni uzivatele
function loginUser(rqParameter)
{
  g_logMessage += 'Login-';
  let dataParams = checkAndGetParameters(rqParameter, {}, false);  //  kontrola vyplneni

  let userData = findUser(dataParams.userParameters.email, C_COL_Email);

  if (userData == null) {
    throwError("InvalidEmail", 'ERR_LOGIN_INVALID_EMAIL');
  } else {
    g_logMessage += 'UData-';
    let userValues = userData.getValues()[0];

    if (userValues[C_COL_RegisteredAt - 1] == null || userValues[C_COL_RegisteredAt - 1].length === 0) {  //  kontrola aktivace
      throwError("NotActivated", 'ERR_LOGIN_NOT_ACTIVATED');
    }
    else if (userValues[C_COL_PasswordHash - 1] == rqParameter.password) {                                       //  kontrola hesla
      const token = getHash();
      sheetUsers.getRange(userData.getRow(), C_COL_LoginToken, 1, 1).setValue(token);
      extendSession(userData.getRow());

      const rights = checkRights(userValues[C_COL_Rights - 1], rqParameter.action);
      const domain = (rights.role == "A" ? "admin" : rqParameter.domain || getSetting('currentRace'));

      let userParameters =  getAllUserData(userValues[C_COL_Parameters - 1], null);
      
      if (userParameters.hasOwnProperty(domain)) //  neni v teto domene
        userParameters =  userParameters[domain];
      else {
        const keys = Object.keys(userParameters);
        const lastKey = keys[keys.length - 1];       // poslední klíč
        userParameters = userParameters[lastKey];
      }

      g_logMessage += 'Logged-OK'
      g_responseMessage = getText('LOGIN_LOGGED_IN');

      return {loginToken: token, email: userValues[C_COL_Email - 1], rights: rights.rightsArray, role: rights.role, userName: userParameters.name +" "+ userParameters.surname};
    } else {
      throwError("InvalidPassword", 'ERR_LOGIN_INVALID_EMAIL');
    }
  }
} //  loginUser

//  ------------------------------------------------------------------------------------
//  nacteni dat uzivatele
function getUserData(rqParameter)
{
  g_logMessage += 'getUserData-';
  let raceList = getRaceList();
  let userData = checkToken(rqParameter.token, rqParameter.action);
  let userValues = userData.getValues()[0];

  extendSession(userData.getRow());

  let userParameters =  getAllUserData(userValues[C_COL_Parameters - 1], null);
  
  if (userParameters.hasOwnProperty(rqParameter.domain))  //  je v teto domene (registrovany)
    userParameters = {[rqParameter.domain]: userParameters[rqParameter.domain]};  //  vrat jen tuto registraci
  g_logMessage += 'OK';

  return {userParameters, raceList, email: userValues[C_COL_Email - 1]};
} //  getUserData

//  ------------------------------------------------------------------------------------
//  odhlaseni uzivatele
function logoutUser(rqParameter)
{
  g_logMessage += 'Logout-';
  let userData = checkToken(rqParameter.token, rqParameter.action);

  g_logMessage += 'UData-';
  sheetUsers.getRange(userData.getRow(), C_COL_LoginToken, 1, 1).setValue('');    //  LoginToken

  g_responseMessage = getText('LOGOUT_LOGGED_OUT');
  g_logMessage += 'OK';
} //  logoutUser

//  ------------------------------------------------------------------------------------
//  zadost o resest hesla
function forgotPassword(rqParameter)
{
  g_logMessage += 'ForgotPwd-';
  let dataParams = checkAndGetParameters(rqParameter, {}, false);  //  kontrola vyplneni
  let source = getSource(dataParams);

  let userData = findUser(dataParams.userParameters.email, C_COL_Email);
  
  if (userData != null) {
    g_logMessage += 'UData-';
    sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordAt, 1, 1).setValue(new Date());
    sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordHash, 1, 1).setValue(getHash());
    const userValues = userData.getValues()[0];

    const expireTime = new Date(new Date().valueOf() + 60000 * getSetting('resetPasswordTimeout'));

    // reset token je slozen z ulozeneho tokenu +'g'+ email v HEXa (aby byl email ve formulari na reset)
    sendEmailWithTemplate('EML_forgotPassword', rqParameter.email, getText('EML_RESET_SUBJECT'),
        [ { name: "token",            value: userValues[C_COL_ResetPasswordHash - 1] +'g'+ hexEncode(userValues[C_COL_Email - 1]) },  //  token je slozen z hashe a encoded emailu
          { name: "expiretime",       value: dateToString(expireTime, g_dateTimeFormat)},
          { name: "optionalParams",   value: source }
        ]
      );
  }
  g_responseMessage = getText('RESET_PWD_RQ_ACCEPTED');
} //  forgotPassword

//  ------------------------------------------------------------------------------------
function changePassword(rqParameter)
{
  g_logMessage += 'ChangePwd-';
  let userData = checkToken(rqParameter.token, rqParameter.action);
  let userValues = userData.getValues()[0];
  extendSession(userData.getRow());

  if (userValues[C_COL_PasswordHash - 1] != rqParameter.oldPassword)
    throwError("InvalidPassword", 'ERR_CHANGE_PWD_INVALID_PWD');
  else if (userValues[C_COL_PasswordHash - 1] === rqParameter.password)
    throwError("PasswordEquals", 'ERR_CHANGE_PWD_PWD_EQUALS');
  else {
    sheetUsers.getRange(userData.getRow(), C_COL_PasswordHash, 1, 1).setValue(rqParameter.password);
  }
  g_responseMessage = getText('CHANGE_PWD_CHANGED');
  g_logMessage += 'OK';
} //  changePassword

//  ------------------------------------------------------------------------------------
function resetPassword(rqParameter)
{
  g_logMessage += 'ResetPwd-';
  let dataParams = checkAndGetParameters(rqParameter, {}, false);

  let userData = findUser(dataParams.userParameters.token, C_COL_ResetPasswordHash); //  najdi podle resetTokenu
  
  if (userData != null) {
    g_logMessage += 'UData-';

    const userValues = userData.getValues()[0];
    if (new Date().valueOf() - new Date(userValues[C_COL_ResetPasswordAt - 1]).valueOf() < 60000 * getSetting('resetPasswordTimeout') ) {
/*
      if (getSource(dataParams).length > 0) {  //  RESET HESLA z registrace na novy zavod
        //  vraci seznam vsech zavodu        
        return getAllUserData(userValues[C_COL_Parameters - 1]);

      } else {  */
        sheetUsers.getRange(userData.getRow(), C_COL_PasswordHash, 1, 1).setValue(dataParams.userParameters.password);
        sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordAt, 1, 1).setValue('');
        sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordHash, 1, 1).setValue('');

        g_responseMessage = getText('RESET_PWD_CHANGED');
//      }
    } else {
      throwError("ResetPwdExpired", 'RESET_PWD_EXPIRED');
    }
  } else {
    throwError("ResetPwdRqNotFound", 'RESET_PWD_NOT_CHANGED');
  }
} //  resetPassword

//  ------------------------------------------------------------------------------------
function getRaceList()
{
  let raceList = {};

  for (let i = 1; i < racesData.length; i++) {  //  bez hlavicky
    let race = JSON.parse(racesData[i][1]);
    raceList[racesData[i][0]] = {"raceName": race.raceName, "applicationDeadline": race.applicationDeadline}
  }

  return raceList;
} //  getRaceList

//  ------------------------------------------------------------------------------------
// Wrapper pro ukládání dokumentu přes doPost.action=savedocument
//  TODO allowedDocumentMimeTypes v settings oddelene carkou. application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document
//  maxDocumentSize
function saveDocument(rqParameter) {
  g_logMessage += 'SaveDocument-';
  // ověřit token a práva
  checkToken(rqParameter.token, 'savedocument');

  // konfigurace validace (pokud nastaveno v Settings)
  const maxSize = Number(getSetting('maxDocumentSize')) || 10 * 1024 * 1024; // default 10MB
  const allowedMimeSetting = (getSetting('allowedDocumentMimeTypes') || '').trim();
  const allowedMimes = allowedMimeSetting ? allowedMimeSetting.split(',').map(s => s.trim()) : [];

  const hasFile = !!(rqParameter.fileBase64 && rqParameter.filename);

  // validace délky pokud klient poslal size
  if (hasFile && rqParameter.size) {
    if (Number(rqParameter.size) > maxSize) {
      throwError("FileTooLarge", "ERR_INVALID_PARAMETER");
    }
  }

  // validace mime
  if (hasFile && allowedMimes.length > 0 && rqParameter.mimeType) {
    if (allowedMimes.indexOf(rqParameter.mimeType) === -1) {
      throwError("FileTypeNotAllowed", "ERR_INVALID_PARAMETER");
    }
  }
  g_logMessage  += 'hasFile:'+ hasFile +'-';

  // připrav payload pro saveRecord
  const payload = {
    row: rqParameter.row ? Number(rqParameter.row) : null,
    fileBase64: hasFile ? (rqParameter.fileBase64.indexOf(',') > -1 ? rqParameter.fileBase64.split(',')[1] : rqParameter.fileBase64) : null,
    filename: rqParameter.filename || '',
    mimeType: rqParameter.mimeType || '',
    docName: rqParameter.docName || '',
    description: rqParameter.description || '',
    published: rqParameter.published ? true : false,
    fileId: rqParameter.fileId || ''
  };


  let res;
  if (hasFile) {
    res = saveRecord(payload); // použije existující logiku pro upload / přepis souboru a zápis do sheet
  } else if (payload.row) {
    // jen metadata update
    res = updateRecordMetadata({ row: payload.row, docName: payload.docName, description: payload.description, published: payload.published });
    // normalize response
    res = { ok: true, row: payload.row, fileId: payload.fileId || '' };
  } else {
    throwError("NoFileOrRow", "ERR_INVALID_PARAMETER");
  }

  // Po úspěšném uložení vrátíme aktualizovaný seznam (admin view)
  const documents = getDocumentList({ token: rqParameter.token, alldocuments: '1' });

  return { ok: true, saved: res, documentList: documents };
}