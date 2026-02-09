const C_SHEET_USERS_ID    = "1HmNHVjqBVCMOy0hz9g6FB-6WRU68tyv0tuNWd9Sz-R4"; //  Sheet s tabulkou useru
const C_SHEET_SERVICE_ID  = "1HmNHVjqBVCMOy0hz9g6FB-6WRU68tyv0tuNWd9Sz-R4"; //  Sheet s rizenim zavodu
const C_DOMAIN_GENERAL    = 'general';                                      //  nazev general domeny pro UserAttributes
const C_FOLDERID_DOCUMENTS = '1dlVyQh3UNvJecAzXGFAQa725ZfBycocn';
const g_dateFormat  = 'dd.MM.yyyy HH:mm';

const sheetUsers        = SpreadsheetApp.openById(C_SHEET_USERS_ID).getSheetByName('Users');          //  sheet klientu
const sheetMonitor      = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName('Monitor');        //  sheet monitorovani prichozich zprav
const userAttributes    = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName('UserAttributes');
const sheetTexts        = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName('StdText');
const sheetSettings     = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName('Settings');
const sheetRaces        = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName('Races');
const sheetNotes        = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName('Notes');
const sheetDocuments    = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName('Documents');

const userHeader = sheetUsers.getRange(1, 1, 1, sheetUsers.getLastColumn()).getValues()[0];

const C_COL_Parameters          = userHeader.indexOf('parameters') + 1;
const C_COL_Rights              = userHeader.indexOf('rights') + 1;
const C_COL_RegisteredAt        = userHeader.indexOf('registeredAt') + 1;
const C_COL_PasswordHash        = userHeader.indexOf('passwordHash') + 1;
const C_COL_LoginToken          = userHeader.indexOf('loginToken') + 1;
const C_COL_LogedAt             = userHeader.indexOf('loggedAt') + 1;
const C_COL_ResetPasswordHash   = userHeader.indexOf('resetPasswordHash') + 1;
const C_COL_ResetPasswordAt     = userHeader.indexOf('resetPasswordAt') + 1;
const C_COL_Email               = userHeader.indexOf('email') + 1;
const C_COL_Name                = userHeader.indexOf('name') + 1;
const C_COL_Surname             = userHeader.indexOf('surname') + 1;

const userAttributesData  = userAttributes.getRange(1, 1, userAttributes.getLastRow(), userAttributes.getLastColumn()).getValues();
const racesData           = sheetRaces.getRange(1, 1, sheetRaces.getLastRow(), sheetRaces.getLastColumn()).getValues();
const stdTexts            = sheetTexts.getRange(2,1,sheetTexts.getLastRow() - 1, sheetTexts.getLastColumn() - 1).getValues();
const languageList        = sheetTexts.getRange(1, 2, 1, sheetTexts.getLastColumn() - 2).getValues()[0];  //  seznam podporovanych jazyku - bez popisu
const settingsParams      = sheetSettings.getRange(2,1,sheetSettings.getLastRow() - 1, 3).getValues();

const C_DEFAULT_RIGHTS  = {rights:["edit","changepassword","logout","getuserdata","registration"], role:"U"};