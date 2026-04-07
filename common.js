//  ------------------------------------------------------------------------------------
let g_runTest = false;
let g_languageColumn  = 1;
let g_monitorRow      = 0;
let g_logMessage      = "";
let g_errorCode       = "";
let g_responseMessage = "";
let g_domainParameters  = {};   //  parametry domeny/zavodu. Plni se v checkValidActionDomain
let g_dateTimeFormat  = 'dd.MM.yyyy HH:mm';
let g_settingsCache   = {};

//  ------------------------------------------------------------------------------------
//  zalozi radek monitoru
function startMonitor(rqParameter)
{
  g_monitorRow = sheetMonitor.appendRow([new Date(), rqParameter, {g_logMessage}]).getLastRow();
}

function endMonitor(responseData)
{
  let json = {"logMessage": g_logMessage, "errorCode": g_errorCode, responseData: getSetting('logResponse') ? responseData: ''};
  if (g_monitorRow > 0)
    sheetMonitor.getRange(g_monitorRow, 3).setValue(json);
    
  Logger.log(responseData);
}

//  ------------------------------------------------------------------------------------
//  podle hodnoty(emailu/token-hashe) najde radek(range) s userem. Pokud nenajde, vraci null
function findUser(value, column)
{
  if (value == null || value === '')
    return null;

  const lastRow = sheetUsers.getLastRow();
  if (lastRow < 2)
    return null;

  const range = sheetUsers
    .getRange(2, column, lastRow - 1, 1)
    .createTextFinder(value)
    .matchEntireCell(true)
    .findNext();

  if (range == null)
    return null;

  return sheetUsers.getRange(range.getRow(), 1, 1, sheetUsers.getLastColumn());
}

//  ------------------------------------------------------------------------------------
//  vytvori unikatni hash (podle aktualniho data) pro login, registraci a reset hesla
function getHash()
{
  let signature = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Math.random().toString() + new Date().toISOString());
  let hexString = signature
    .map(function(byte) {
        // Convert from 2's compliment
        let v = (byte < 0) ? 256 + byte : byte;

        // Convert byte to hexadecimal
        return ("0" + v.toString(16)).slice(-2);
    })
    .join("");
  return hexString;
}

//  ------------------------------------------------------------------------------------
//  vrati hodnotu ze seznamu parametru
function getParamFromList(aParamName, aDataList, column)
{
  for (let i = 0; i < aDataList.length; i++) {
    if (aDataList[i][0] == aParamName) {
      return aDataList[i][column];
    }
  }
  return '';
}
//  ------------------------------------------------------------------------------------
//  vrati hodnotu z Settings
function getSetting(aParamName) 
{
  if (Object.prototype.hasOwnProperty.call(g_settingsCache, aParamName))
    return g_settingsCache[aParamName];

  const settingValue = getParamFromList(aParamName, settingsParams, 1);
  g_settingsCache[aParamName] = settingValue;
  return settingValue;
}
//  vrati hodnotu z StdText
function getText(aParamName) 
{
  return getParamFromList(aParamName, stdTexts, g_languageColumn);
}
//  ------------------------------------------------------------------------------------
//  logovani na tri znaky
function log (a_val)
{
    Logger.log(a_val);
}

//  ------------------------------------------------------------------------------------
//  zaloguje volani
//  zkontroluje povinne parametry pozadavku - Action, Domain
function checkValidActionDomain(rqParameter)
{
  log('- checkValidActionDomain')
  startMonitor(rqParameter);

  if (typeof rqParameter.action == "undefined")
    throwError("InvalidRQAction", 'ERR_INVALID_REQUEST');
  else
    rqParameter.action = rqParameter.action.toLowerCase();

  //  kontrola povolenych akci
  if (JSON.parse(getSetting('allowedActions')).allowedActions.indexOf(rqParameter.action) === -1)
    throwError("InvalidRQAllowedAction", 'ERR_INVALID_REQUEST');

  if (typeof rqParameter.domain == "undefined") {    //  domain nevyplneno

    // pro login domain optional
    if (rqParameter.action === 'registration' || rqParameter.action === 'registrationsubmit' || 
        rqParameter.action === 'edit' || rqParameter.action === 'forgotpassword' || rqParameter.action === 'racerlist') //  povinne
      throwError("InvalidRQDomain", 'ERR_INVALID_REQUEST');
    
  } else {
    rqParameter.domain = rqParameter.domain.toLowerCase();

    //  kontrola a nacteni parametru domeny
    try {
      let superSQL = SUPERSQL(
        "SELECT P.params "+
        "FROM ? P "+
        "WHERE code = ?", racesData, rqParameter.domain);
        g_domainParameters = JSON.parse(superSQL[1][0]);
    } catch (e) {
      throwError("InvalidRQAllowedDomain", 'ERR_INVALID_REQUEST');
    }
    log(g_domainParameters);
  }
//  const allowedDomains = JSON.parse(getParam('allowedDomains'));
//  if (allowedDomains.hasOwnProperty(data.domain))   // Ověření existence domeny
//    domainParameters = allowedDomains[data.domain];
//  else

  g_languageColumn = languageList.indexOf((rqParameter.language || 'CS').toUpperCase()) + 1;
  if (g_languageColumn !== 1)
    g_dateTimeFormat = 'yyyy-MM-dd HH:mm';
     
  return rqParameter;
} //  checkValidActionDomain

//  ------------------------------------------------------------------------------------
//  zkontroluje prava
function checkRights(userRights, action)
{
  let haveRights = false;

  const rightsJSON = JSON.parse(userRights);
  if (rightsJSON.rights.indexOf(action) > -1) //  akce je v seznamu prav
  {
    haveRights = true;
  }
  log("checkRights = " + haveRights);
  return {haveRights, role: rightsJSON.role, rightsArray: rightsJSON.rights};
} //  checkRights

//  ------------------------------------------------------------------------------------
//  zkontroluje vyplnene parametry
//  naplni data do JSON
//  getAllUserData - vraci vsechna uzivatelska data pro domenu
function checkAndGetParameters (rqParameter, parameters, getAllUserData)
{
  log('- checkAndGetParameters')

  let userParameters = parameters;
  let printParameters = {};  //  hodnoty, ktere jsou vyplneny a vhodne pro dalsi prezentaci
  let superSQL = SUPERSQL(
    "SELECT P.code, P.type, P.attributes, P.name "+
    "FROM ? P ", userAttributesData);
  superSQL.shift(); //  odstranit hlavicku

  //  projdem parametry
  superSQL.forEach(function (parameterRow)
  {
    //  projdem domeny (sloupec attributy)
    JSON.parse(parameterRow[2]).domains.forEach(function (domain)
    {
      if (( domain.name === rqParameter.domain || domain.name === C_DOMAIN_GENERAL) && //  parametr odpovida zpracovane domene || General
          ( domain.actions.indexOf(rqParameter.action) > -1 || getAllUserData )        //  akce je povolena pro domenu || chci vsechna uzivatelska data
        )
      {
        let isPrintHidden = false;

        //  ulozit hodnotu
        if (getAllUserData)
          userParameters[parameterRow[0]] = parameters[parameterRow[0]];  //  data beru z ulozenych v DB
        else if (parameterRow[0] === 'email') { //  hardcode Email
          if (rqParameter[parameterRow[0]])
            userParameters[parameterRow[0]] = (rqParameter[parameterRow[0]] ? rqParameter[parameterRow[0]].toLowerCase(): "");
        } else
          userParameters[parameterRow[0]] = rqParameter[parameterRow[0]];
        if (domain.options != null) {
          if (!getAllUserData &&                                                                                      //  nechci vsechna uzivatelska data - kontroluji
              domain.options.indexOf("required") > -1 &&                                                              //  Required,
              ( typeof userParameters[parameterRow[0] /* parameterName */] === "undefined" || userParameters[parameterRow[0]] === "" )  //  ale neni vyplnen v datech
             )
          {
            log('chybi '+ parameterRow[0]);
            throwError("RequiredParamMissing-"+ parameterRow[0], "ERR_INVALID_PARAMETER");
          }
          if (domain.options.indexOf("printHidden") > -1) //  skryty pro tisk
            isPrintHidden = true;

        }
        if (!isPrintHidden && userParameters[parameterRow[0]])                   //  neni skryty pro tisk a je vyplnen
          printParameters[parameterRow[0]] = userParameters[parameterRow[0]];
      }
    });
  });
  g_logMessage += 'Ch&Saved-';
  let dataParams = {userParameters, printParameters}

  return dataParams;
} //  checkAndGetParameters

//  ------------------------------------------------------------------------------------
//  zkontroluje token a opravneni. Vraci userData
function checkToken (token, action)
{
  log('>>>>>checkToken')
  log(token);
  if (token != null && token.length > 0)
  {
    let userData = findUser(token, C_COL_LoginToken);
  log(userData);

    if (userData == null) {
      throwError("loginTokenNotFound", 'ERR_CHECKTOKEN');  //  token nenalezen v DB
    } else {
      let userValues = userData.getValues()[0];
      log(userValues)
      //  kontrola platnosti session
      if (new Date().valueOf() - new Date(userValues[C_COL_LogedAt - 1]).valueOf() > 60000 * getSetting('sessionTimeout') ) {
        throwError("sessionTimeout", 'ERR_SESSION_TIMEOUT');  //  timeout
      }
      else if (!checkRights(userValues[C_COL_Rights - 1], action).haveRights) {
        throwError("noRights", 'ERR_NO_RIGHTS');  //  token nalezen, ale nesedi opravneni
      }      
    }
    log("checkToken row = "+ userData.getRow())
    return userData;
  } else
    throwError("loginTokenNull", 'ERR_CHECKTOKEN');  //  prazdny token

} //  checkToken

//  ------------------------------------------------------------------------------------
/* //  vraci volitelny parametr source (resp jen pokud je hodnota = registerForm)
function getSource (dataParams)
{
  let source = '';

  if (dataParams.userParameters.source && dataParams.userParameters.source === 'registerForm')
    source = '&source=registerForm';
  Logger.log('source = %s', source);
  return source;
} //  getSource
*/
//  ------------------------------------------------------------------------------------
//  vrati parametry vsech zavodu
function getAllUserData(parameters, domain)
{
  log('getAllUserData>>> '+ domain)
  let returnJSON = {};
  let userParameters = JSON.parse(parameters);

  for (let domainName in userParameters) {
    if (userParameters.hasOwnProperty(domainName) && 
        (domain == null || domain == "undefined" || domainName == domain) //  vsechny zavody nebo jen konkretni
    ) {
      returnJSON[domainName] = checkAndGetParameters({domain: domainName}, userParameters[domainName], true).printParameters;   //  nacteni uzivatelskych dat pro jednotlive domeny
    }
  }
  log('<<<getAllUserData')
  
  return returnJSON;
} //  getAllUserData

//  ------------------------------------------------------------------------------------
//  text(email adresu) prevede na Hexa
function hexEncode(aStr)
{
  const text = aStr.toString();
  let result = '';
  for (let i = 0; i < text.length; i++) {
      result +=  text.charCodeAt(i).toString(16);
  }
  return result;
}
/* //  zaHexovany text (email) prevede na text - pouzito na klientu
function hexDecode(aStr)
{
  const hex = aStr.toString();
  let result = '';
  for (let i = 0; i < hex.length; i += 2)
    result += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
  return result;
} */

//  ------------------------------------------------------------------------------------
//  vyvola uzivatelskou chybu
function throwError(name, message)
{
  throw {name, message:getText(message), userException:true};
} //  throwError

//  ------------------------------------------------------------------------------------
// Vygenerování dynamické tabulky pro parametry
function generateTemplateTable(parameters)
{
  let tableRows = "";
  for (let key in parameters) {
      Logger.log('%s = %s', key, parameters[key])
    if (parameters.hasOwnProperty(key) && parameters[key]) {  //  hodnota je vyplnena
      tableRows += `<tr><td>${getText('ATTR_'+ key)}</td><td>${parameters[key]}</td></tr>`;
    }
  }
  log('generateTemplateTable---')
  return tableRows;
} //  generateTemplateTable

function trimTrailingSlash_(value)
{
  return String(value || '').replace(/\/+$/, '');
}

function trimLeadingHashSlash_(value)
{
  return String(value || '').replace(/^#?\/?/, '');
}

function getRuntimeMailContext_()
{
  const defaultSiteHost = String(g_domainParameters.siteURL || '').trim();
  const defaultAppBaseUrl = defaultSiteHost ? `https://www.${defaultSiteHost}` : '';
  const appBaseUrl = trimTrailingSlash_(getScriptProperty_('PPV_APP_BASE_URL', defaultAppBaseUrl));
  const siteHost = String(getScriptProperty_('PPV_SITE_HOST', defaultSiteHost)).trim() || defaultSiteHost;
  const supportEmail = String(getScriptProperty_('PPV_SUPPORT_EMAIL', `registrace@${defaultSiteHost || 'ppvcup.cz'}`)).trim();
  const senderName = String(getScriptProperty_('PPV_EMAIL_SENDER_NAME', g_domainParameters.emailSenderName || 'PPV Cup')).trim();
  const replyTo = String(getScriptProperty_('PPV_EMAIL_REPLY_TO', supportEmail)).trim();
  const fromEmail = String(getScriptProperty_('PPV_EMAIL_FROM', `registrace@${defaultSiteHost || 'ppvcup.cz'}`)).trim();
  const environmentLabel = String(getScriptProperty_('PPV_ENV_LABEL', '')).trim().toUpperCase();
  const publicRootPath = trimLeadingHashSlash_(getScriptProperty_('PPV_PUBLIC_ROOT_PATH', ''));

  return {
    ...g_domainParameters,
    siteURL: siteHost,
    siteHost,
    appBaseUrl: publicRootPath ? `${appBaseUrl}/${publicRootPath}` : appBaseUrl,
    supportEmail,
    emailSenderName: senderName,
    replyTo,
    fromEmail,
    environmentLabel,
  };
}

//  ------------------------------------------------------------------------------------
function sendEmailWithTemplate(templateName, recipient, subject, params)
{
  Logger.log('Email to:%s subject: %s', recipient, subject);
  // Načtení HTML šablony jako text
  let template = HtmlService.createHtmlOutputFromFile(templateName +'_'+ languageList[g_languageColumn - 1]).getContent();
  const mailContext = getRuntimeMailContext_();
  
  // Dynamická náhrada všech parametrů
  (params || []).forEach(param => {
    const placeholder = `{{${param.name}}}`;                  // Hledaný výraz ve tvaru {{nazev}}
    template = template.replaceAll(placeholder, param.value); // Nahrazení hodnoty
  });

  // náhrada parametrů závodu
  for (let key in mailContext) {
    if (mailContext.hasOwnProperty(key)) {
      //  Logger.log('%s = %s', key, g_domainParameters[key])
      const placeholder = `{{${key}}}`;                       // Hledaný výraz ve tvaru {{nazev}}
      template = template.replaceAll(placeholder, g_domainParameters[key]); // Nahrazení hodnoty
    }
  }
/*
  let message = {
    from: "registrace@"+ g_domainParameters.siteURL,  //  treba zalozit alias
    to: recipient,
    subject: subject,
    htmlBody: template,
    replyTo: "registrace@"+ g_domainParameters.siteURL,
    name: g_domainParameters.emailSenderName  //  treba zalozit alias
  }

  // Odeslání e-mailu
  MailApp.sendEmail(message);
*/
  //  odeslani pres GmailApp
  let options = {
    htmlBody: template,
    replyTo: "registrace@"+ g_domainParameters.siteURL,
    name: g_domainParameters.emailSenderName,  //  treba zalozit alias
    from: "registrace@"+ g_domainParameters.siteURL//'karel.slajer@elinet.cz'//
  }
  const emailOverrideTo = getScriptProperty_("PPV_EMAIL_OVERRIDE_TO", "jiri.janda@elinet.cz").trim();
  const targetRecipient = emailOverrideTo || recipient;
  const effectiveSubject = emailOverrideTo ? `[DEV:${recipient}] ${subject}` : subject;
  GmailApp.sendEmail(targetRecipient, effectiveSubject, "", options);

} //  sendEmailWithTemplate

function sendEmailWithTemplate(templateName, recipient, subject, params)
{
  Logger.log('Email to:%s subject: %s', recipient, subject);
  let template = HtmlService.createHtmlOutputFromFile(templateName +'_'+ languageList[g_languageColumn - 1]).getContent();
  const mailContext = getRuntimeMailContext_();

  (params || []).forEach(param => {
    const placeholder = `{{${param.name}}}`;
    template = template.replaceAll(placeholder, param.value);
  });

  for (let key in mailContext) {
    if (mailContext.hasOwnProperty(key)) {
      const placeholder = `{{${key}}}`;
      template = template.replaceAll(placeholder, mailContext[key]);
    }
  }

  let options = {
    htmlBody: template,
    replyTo: mailContext.replyTo,
    name: mailContext.emailSenderName,
    from: mailContext.fromEmail
  }
  const emailOverrideTo = getScriptProperty_("PPV_EMAIL_OVERRIDE_TO", "jiri.janda@elinet.cz").trim();
  const targetRecipient = emailOverrideTo || recipient;
  const subjectPrefix = mailContext.environmentLabel ? `[${mailContext.environmentLabel}] ` : '';
  const effectiveSubject = emailOverrideTo ? `${subjectPrefix}[MAIL->${recipient}] ${subject}` : `${subjectPrefix}${subject}`;
  GmailApp.sendEmail(targetRecipient, effectiveSubject, "", options);

} //  sendEmailWithTemplate

//  ------------------------------------------------------------------------------------
function dateToString (date, format)
{
  return Utilities.formatDate(date, Session.getScriptTimeZone(), format);
}

// Formátování datumu ve formátu yyyy-MM-dd
const formatDate = (dateString) => {
  if (!dateString) return '';
  return dateToString(new Date(dateString), 'yyyy-MM-dd');
};

//  ------------------------------------------------------------------------------------
//  prodlouzi trvani session
function extendSession(row)
{
  sheetUsers.getRange(row, C_COL_LogedAt, 1, 1).setValue(new Date()); //  prodlouzit session
}

//  ------------------------------------------------------------------------------------
function getJSONValue(jsonString, key) {
  try {
    var obj = JSON.parse(jsonString);
    return obj[key] || "Key not found";
  } catch (e) {
    return "Invalid JSON";
  }
}
function reauth() {
  SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheets();
  DriveApp.getRootFolder().getName();
}
