function reauth() {
  // 1) Sheets scope
  SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheets();

  // 2) DriveApp scope (basic Drive)
  DriveApp.getRootFolder().getName();

  // 3) GmailApp scope (Mail)
  // Neodesílá nic, jen sáhne na metadata účtu
  GmailApp.getAliases();

  // 4) Advanced Drive API v3 (serviceId: drive, userSymbol: Drive)
  // About.get je nejlehčí "read" volání
  try {
    const about = Drive.About.get({ fields: "user,storageQuota" });
    Logger.log("Drive About OK: " + JSON.stringify(about.user));
  } catch (e) {
    Logger.log("Drive API v3 NOT OK: " + e);
    throw e;
  }

  // 5) Advanced Gmail API v1 (serviceId: gmail, userSymbol: Gmail)
  try {
    const profile = Gmail.Users.getProfile("me");
    Logger.log("Gmail API OK: " + JSON.stringify(profile));
  } catch (e) {
    Logger.log("Gmail API v1 NOT OK: " + e);
    throw e;
  }

  Logger.log("reauth OK");
}
