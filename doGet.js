//  -------------------------------------------
// ACTIONs:
//    - notes - seznam novinek (umi strankovani)
//    - racerlist - seznam zavodniku (umi strankovani)
//  pro presnejsi parametry viz testGet.gs
function doGet(e)
{
  g_logMessage = 'Get-';
  let responseData = {};
  log(e);

  try {
    if (e?.parameter) {
      let rqParameter = checkValidActionDomain(e.parameter);

      if (rqParameter.action === 'getsoaringdata') 
          responseData = getSoaringData(rqParameter);
      
      else if (rqParameter.action === 'racermanagement')
          checkToken(rqParameter.token, rqParameter.action);
      
      else if (rqParameter.action === 'documentmanagement') 
          checkToken(rqParameter.token, rqParameter.action);
      
      else if (rqParameter.action === 'checkemail')
          responseData = checkEmail(rqParameter);
      
      else {
        if (rqParameter.action === "notes")   //  pozadavek na seznam novinek + pocasi
          responseArray = getNoteList();
          //  weatherJSON = getWeatherJSON();
        else if (rqParameter.action === "racerlist")  //  pozadavek na seznam zavodniku
          responseArray = getRacerList(rqParameter);
        else if (rqParameter.action === "documentlist") //  pozadavek na seznam zavodniku
          responseArray = getDocumentList(rqParameter);
        else
          throwError("ActionNotImplemented", 'ERR_INVALID_REQUEST');

        g_logMessage  += 'HaveData-';
        responseArray = applyOffsetLimit(rqParameter, responseArray);
        g_logMessage  += 'rows=' + responseArray.length;

        responseData = JSON.stringify(responseArray);
      }
    } else {
      throwError("InvalidRequest", 'ERR_INVALID_REQUEST');
    } 
    
  } catch (error) {
    g_logMessage += "ERROR";
    g_errorCode = error.name;
    if (error.userException)
      g_responseMessage = error.message;
    else {
      g_responseMessage = getText('CRITICAL_ERROR');
      g_logMessage += ":"+ error.message;
    }
    log(error.name);
  }
  endMonitor({responseData});
  let response = { 'message': (g_responseMessage), 'isError':(g_errorCode.length > 0)};

  //  RETURN
  if (g_errorCode.length === 0) {
    if (e?.parameter?.action == "racermanagement") {
      return HtmlService.createHtmlOutputFromFile('racerManagement_index');
    }
    else if (e?.parameter?.action == "documentmanagement") {
      return HtmlService.createHtmlOutputFromFile('documents_index');
    }
    else if (e?.parameter?.action == "getsoaringdata")
      response = responseData
    else
      response.responseData = responseData;
  }

  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON)
}

//  -------------------------------------------
function getRacerList (rqParameter)
{
  g_logMessage  += 'RacerList-';
  log('- getRacerList');
  const usersData = sheetUsers.getRange(1, 1, sheetUsers.getLastRow(), 2).getValues();
  let racerArray = [];

  let superSQL = SUPERSQL(
  "SELECT P.email, P.parameters "+
  "FROM ? P ", usersData);
  superSQL.shift(); //  odstranit hlavicku

  superSQL.forEach(function (userRow)
  {
    let userParameters = JSON.parse(userRow[1]);
    //  projdem domeny (sloupec attributy)
    if (userParameters.hasOwnProperty(rqParameter.domain) &&  //  zavodnik ma parametry pro domenu
        (!rqParameter.email || rqParameter.email.toLowerCase() == userRow[0]) &&  //  nebo pokud je email tak je shodny
        userParameters[rqParameter.domain].status != 'D'
      ) 
    {  
      dataParams = checkAndGetParameters(rqParameter, userParameters[rqParameter.domain], true);
      //  if (dataParams.userParameters.status != 'D')
        racerArray.push(dataParams.printParameters);
    }
  });
  log('racerArray.length - '+ racerArray.length);
  return racerArray;
} //  getRacerList

//  -------------------------------------------
function getNoteList ()
{
  g_logMessage  += 'Notes-';
  log('- getNoteList')

  const data = sheetNotes.getRange(1, 2, sheetNotes.getLastRow(), 6).getDisplayValues();
  const headers = data.shift();                         //  hlavicka, seznam sloupcu
  const published = data.filter(function(row) {
    return row[1] === "TRUE";
  });

  let notesArray = published.map(r => {
    let obj = {};
    headers.forEach((h, i) => {
      obj[h] = r[i];
    });
    return obj;
  })

  return notesArray;
} //  getNoteList

//  -------------------------------------------
//  seznam dokumentu v google drive
function getDocumentList (rqParameter)
{
  g_logMessage  += 'DocumentList-';
  log('- getDocumentList')

  const data = sheetDocuments.getRange(1, 1, sheetDocuments.getLastRow(), 7).getValues();
  const headers = data.shift();                         //  hlavicka, seznam sloupcu

  // rozhodneme, jestli chceme vsechny záznamy (alldocuments param) - povolit pouze po overeni tokenu
  const wantAll = rqParameter && (rqParameter.alldocuments === '1' || rqParameter.alldocuments === 'true');
log('wantAll=' + wantAll);
  let allowAll = false;
  if (wantAll) {
    try {
      // ověření tokenu a práv; pokud checkToken selže, fallbackneme na publikované
log('allowAll=' + allowAll);
      checkToken(rqParameter.token, 'documentmanagement');
      allowAll = true;
log('allowAll=' + allowAll);
    } catch (e) {
      log('getDocumentList: token invalid or no rights, returning published only');
      allowAll = false;
    }
  }
  g_logMessage  += 'allowAll:'+ allowAll +'-';

  const rows = data.filter(r => allowAll ? true : !!r[6]); // r[6] = jen publikovane

  let documentsArray = rows.map(r => {
    let obj = {};

      headers.forEach((h, i) => {
        if (h === 'dateInserted') //  formatovat datum
          obj[h] = dateToString(r[i], g_dateFormat);
        else
          obj[h] = r[i];
      });
      return obj;  
  })

  return documentsArray;
} //  getDocumentList

//  -------------------------------------------
//  zkrati vstupni pole (poznamky, seznam zavodniku) podle parametru limit a offset
function applyOffsetLimit(rqParameter, responseArray)
{
  const limit = typeof rqParameter.limit === "undefined" ? null : rqParameter.limit;
  const limitNumber = /^[1-9]\d*$/.test(limit) ? parseInt(limit) : null;
  const offset = typeof rqParameter.offset === "undefined" ? null : rqParameter.offset;
  const offsetNumber = /^[1-9]\d*$/.test(offset) ? parseInt(offset) : null;
  let retArray = []

  if (limitNumber && offsetNumber) {
    retArray = responseArray.slice(-(limitNumber + offsetNumber), -offsetNumber);
  } else if (limitNumber) {
    retArray = responseArray.slice(-limitNumber);
  } else
    retArray = responseArray

  return retArray;
} //  applyOffsetLimit

//  ------------------------------------------------------------------------------------
function addDevice2Array(dataParams, deviceNr, racerArray)
{
  if (dataParams['deviceType' + deviceNr]) {
    if (dataParams['deviceType' + deviceNr] === 'OGN')
      racerArray.push( 'ogn:' + dataParams['deviceId' + deviceNr]);
    else
      racerArray.push(dataParams['deviceId' + deviceNr]);
  }
}

//  ----------------
function getSoaringData (rqParameter)
{
  g_logMessage  += 'SoaringData-';
  log('- getSoaringData');
  const usersData = sheetUsers.getRange(1, 1, sheetUsers.getLastRow(), 2).getValues();
  let soaringArray = [];

  let superSQL = SUPERSQL(
  "SELECT P.email, P.parameters "+
  "FROM ? P ", usersData);
  superSQL.shift(); //  odstranit hlavicku

  superSQL.forEach(function (userRow)
  {
    let userParameters = JSON.parse(userRow[1]);
    //  projdem domeny
    if (userParameters.hasOwnProperty(rqParameter.domain) &&  //  zavodnik ma parametry pro domenu
        userParameters[rqParameter.domain].gliderClass === rqParameter.gliderClass && // odpovida pozadovane tride
        userParameters[rqParameter.domain].status != 'D' )
    {  
      //  dataParams = checkAndGetParameters(rqParameter, userParameters[rqParameter.domain], true);
      dataParams = userParameters[rqParameter.domain];
      addDevice2Array(dataParams, 1, soaringArray);
      addDevice2Array(dataParams, 2, soaringArray);
    }
  });
  g_logMessage += 'count:'+ soaringArray.length;

  return soaringArray;
} //  getSoaringData


//  ---------------------
//  prevede &#123; na znak
function decodeHTMLEntity(message) {
  let text = new String(message);
  return text.replace(/&#(\d+);/g, function(match, dec) {
    return String.fromCharCode(dec);
  });
}

//  ------------------------------------------
//  vola externi sluzbu a vraci data pocasi v JSON
function getWeatherJSON()
{
  g_logMessage  += 'Weather-';
  const options = {  
    method: "get",
    contentType: "text/xml,charset=UTF-8",
    headers:{
        accept: "application/json"
    },
    muteHttpExceptions: true
  };
  //  volani sluzby
  const response = UrlFetchApp.fetch(getSetting('weatherURL'), options);
  Logger.log(response)

  //  prevod znaku &#123; na normalni a na JSON
  return JSON.parse( decodeHTMLEntity( response ));
}

/*  Testovaci volani, vysledek naplni do sheetu
function fillWeatherSheet()
{
  let weatherArray = [];
  const weatherJSON = getWeatherJSON();
  const weatherKeys = Object.keys(weatherJSON).sort((a, b) => a.localeCompare(b)) 
  const sheetWeather = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName('Weather');

  //  napln pole pro sheet
  weatherKeys.forEach((key, i) => {
    //  puvodni verze obsahovala i jednotky weatherArray.push([key, weatherJSON[key][0], weatherJSON[key][1]]); //  klic, hodnota, 
    weatherArray.push([key, weatherJSON[key]]); //  klic, hodnota
  });

  sheetWeather.getRange(2, 1, weatherArray.length, 2).setValues(weatherArray);
} */