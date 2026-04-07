function configureEnvironment(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("configureEnvironment expects a plain object.");
  }

  const normalized = {};
  Object.keys(config).forEach((key) => {
    if (config[key] === null || typeof config[key] === "undefined") {
      return;
    }
    normalized[key] = String(config[key]);
  });

  PropertiesService.getScriptProperties().setProperties(normalized, false);
  return { ok: true, keys: Object.keys(normalized).sort() };
}

function getEnvironmentConfig() {
  const props = PropertiesService.getScriptProperties().getProperties();
  return {
    ok: true,
    properties: props,
  };
}

function upsertSettingValue_(settingName, settingValue) {
  const lastRow = sheetSettings.getLastRow();
  const values = lastRow > 1 ? sheetSettings.getRange(2, 1, lastRow - 1, 3).getValues() : [];

  for (let i = 0; i < values.length; i++) {
    if (values[i][0] === settingName) {
      sheetSettings.getRange(i + 2, 2).setValue(settingValue);
      return { row: i + 2, updated: true };
    }
  }

  sheetSettings.appendRow([settingName, settingValue, ""]);
  return { row: sheetSettings.getLastRow(), updated: false };
}

function ensureAllowedActionsInclude_(actions) {
  const lastRow = sheetSettings.getLastRow();
  const values = lastRow > 1 ? sheetSettings.getRange(2, 1, lastRow - 1, 3).getValues() : [];
  const rowIndex = values.findIndex((row) => row[0] === "allowedActions");
  if (rowIndex === -1) {
    throw new Error("Settings sheet does not contain allowedActions.");
  }

  let parsed = { allowedActions: [] };
  try {
    parsed = JSON.parse(values[rowIndex][1] || '{"allowedActions":[]}');
  } catch (error) {
    throw new Error("allowedActions setting is not valid JSON.");
  }

  const current = Array.isArray(parsed.allowedActions) ? parsed.allowedActions.slice() : [];
  actions.forEach((action) => {
    if (current.indexOf(action) === -1) current.push(action);
  });

  sheetSettings.getRange(rowIndex + 2, 2).setValue(JSON.stringify({ allowedActions: current }));
  return current;
}

function clearSheetDataRows_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.deleteRows(2, lastRow - 1);
  }
}

function buildPersonalAdminRights_() {
  return {
    rights: [
      "edit",
      "changepassword",
      "logout",
      "getuserdata",
      "registration",
      "notelist",
      "savenote",
      "savedocument",
      "racermanagement",
      "documentmanagement",
    ],
    role: "A",
  };
}

function seedPersonalAdminUser_(config) {
  const currentRace = String(config.currentRace || "ppvcup2026").toLowerCase();
  const adminEmail = String(config.adminEmail || "").trim().toLowerCase();
  const adminPasswordHash = String(config.adminPasswordHash || "").trim();
  const adminName = String(config.adminName || "Jirka").trim() || "Jirka";
  const adminSurname = String(config.adminSurname || "Dev").trim() || "Dev";

  if (!adminEmail) {
    throw new Error("adminEmail is required.");
  }
  if (!adminPasswordHash) {
    throw new Error("adminPasswordHash is required.");
  }

  const row = sheetUsers.getLastRow() + 1;
  sheetUsers.insertRowsAfter(sheetUsers.getLastRow(), 1);

  const userParameters = {};
  userParameters[currentRace] = {
    name: adminName,
    surname: adminSurname,
    email: adminEmail,
    phone: "",
    club: "",
    glider: "",
    imatriculation: "",
    startCode: "",
    gliderClass: "club",
    deviceType1: "",
    deviceId1: "",
    deviceType2: "",
    deviceId2: "",
    paymentDate: "",
    amount: "",
    currency: "CZK",
    status: "A",
  };

  if (C_COL_Email > 0) sheetUsers.getRange(row, C_COL_Email).setValue(adminEmail);
  if (C_COL_Name > 0) sheetUsers.getRange(row, C_COL_Name).setValue(adminName);
  if (C_COL_Surname > 0) sheetUsers.getRange(row, C_COL_Surname).setValue(adminSurname);
  if (C_COL_Parameters > 0) sheetUsers.getRange(row, C_COL_Parameters).setValue(JSON.stringify(userParameters));
  if (C_COL_Rights > 0) sheetUsers.getRange(row, C_COL_Rights).setValue(JSON.stringify(buildPersonalAdminRights_()));
  if (C_COL_RegisteredAt > 0) sheetUsers.getRange(row, C_COL_RegisteredAt).setValue(new Date());
  if (C_COL_PasswordHash > 0) sheetUsers.getRange(row, C_COL_PasswordHash).setValue(adminPasswordHash);
  if (C_COL_LoginToken > 0) sheetUsers.getRange(row, C_COL_LoginToken).setValue("");
  if (C_COL_LogedAt > 0) sheetUsers.getRange(row, C_COL_LogedAt).setValue("");
  if (C_COL_ResetPasswordHash > 0) sheetUsers.getRange(row, C_COL_ResetPasswordHash).setValue("");
  if (C_COL_ResetPasswordAt > 0) sheetUsers.getRange(row, C_COL_ResetPasswordAt).setValue("");

  return { row, email: adminEmail, currentRace };
}

function preparePersonalDevEnvironment(config) {
  const options = config || {};
  const currentRace = String(options.currentRace || getSetting("currentRace") || "ppvcup2026").toLowerCase();
  const documentFolderId =
    String(options.documentFolderId || getScriptProperty_("PPV_DOCUMENTS_FOLDER_ID", "") || "").trim();
  const emailOverrideTo = String(options.emailOverrideTo || "").trim().toLowerCase();

  clearSheetDataRows_(sheetMonitor);
  clearSheetDataRows_(sheetNotes);
  clearSheetDataRows_(sheetDocuments);
  clearSheetDataRows_(sheetUsers);

  const weatherSheet = SpreadsheetApp.openById(C_SHEET_SERVICE_ID).getSheetByName("Weather");
  if (weatherSheet) {
    clearSheetDataRows_(weatherSheet);
  }

  upsertSettingValue_("currentRace", currentRace);
  if (documentFolderId) {
    upsertSettingValue_("documentFolderId", documentFolderId);
  }
  ensureAllowedActionsInclude_(["savedocument"]);

  if (emailOverrideTo) {
    PropertiesService.getScriptProperties().setProperty("PPV_EMAIL_OVERRIDE_TO", emailOverrideTo);
  }

  const admin = seedPersonalAdminUser_({
    adminEmail: options.adminEmail,
    adminPasswordHash: options.adminPasswordHash,
    adminName: options.adminName,
    adminSurname: options.adminSurname,
    currentRace,
  });

  return {
    ok: true,
    currentRace,
    documentFolderId,
    emailOverrideTo,
    admin,
  };
}
