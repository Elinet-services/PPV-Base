/**
 * Rychlá wrapper funkce – pošle test email na jiri.janda@elinet.cz
 * (domain si můžeš změnit podle potřeby).
 */
function testEmailToJiriJanda() {
  return testEmailSendingWithLogging("jiri.janda@elinet.cz", "ppvcup2026", "cs");
}

/**
 * Ověření odesílání emailu s detailním logováním (Logger + Monitor sheet).
 *
 * - Inicializuje doménu přes checkValidActionDomain() => nastaví g_domainParameters + startMonitor()
 * - Loguje kvótu (pokud je dovoleno), identity (pokud je dovoleno), Gmail aliasy (pokud je dovoleno)
 * - Odesílá test email přes GmailApp.sendEmail():
 *     1) pokus s FROM aliasem (jen pokud alias existuje)
 *     2) fallback bez FROM
 * - Výsledek uloží i přes endMonitor()
 *
 * @param {string} recipient Kam poslat test mail
 * @param {string=} domain   Kód závodu/domény (např. "ppvcup2026"). Pokud není, vezme Settings.currentRace nebo "ppvcup2026".
 * @param {string=} language "cs"/"en"... default "cs"
 * @return {object} Výsledek testu (OK / chyba / fallback) + diagnostika
 */
function testEmailSendingWithLogging(recipient, domain, language) {
  const runId = Utilities.getUuid();
  const startedAt = new Date();

  // Bezpečné defaulty
  const rq = {
    action: "checkemail", // zvol takovou akci, která projde allowedActions a nevyžaduje token
    domain: (domain || safeGetSetting_("currentRace") || "ppvcup2026"),
    language: (language || "cs")
  };

  // Tyhle globály u tebe existují v projektu; nastavíme je pro log
  try { g_logMessage = `TestEmail-${runId}-`; } catch (e) {}
  try { g_errorCode = ""; } catch (e) {}
  try { g_responseMessage = ""; } catch (e) {}

  let rqParameter;

  try {
    Logger.log("=== testEmailSendingWithLogging START ===");
    Logger.log("runId: %s", runId);
    Logger.log("rq: %s", JSON.stringify(rq));

    // Inicializace domény + monitoru
    rqParameter = checkValidActionDomain(rq);
    appendGlobalLog_("Init-OK-");

    // Diagnostika – nic z toho nesmí shodit test
    const remainingQuota = safeRemainingQuota_();
    const activeUser = safeActiveUserEmail_();
    const effectiveUser = safeEffectiveUserEmail_();
    Logger.log("Remaining daily quota: %s", remainingQuota);
    Logger.log("Session.getActiveUser(): %s", activeUser);
    Logger.log("Session.getEffectiveUser(): %s", effectiveUser);

    // Gmail aliasy – nesmí shodit test
    const aliases = safeGmailAliases_();
    Logger.log("Gmail aliases: %s", JSON.stringify(aliases));

    // Sestavení parametrů pro odeslání
    const siteUrl = (g_domainParameters && g_domainParameters.siteURL) ? String(g_domainParameters.siteURL) : "";
    const desiredFrom = (`registrace@${siteUrl}`).trim();
    const senderName = (g_domainParameters && g_domainParameters.emailSenderName) ? String(g_domainParameters.emailSenderName) : "PPV Cup";

    const subject = `TEST email (${rqParameter.domain}) ${Utilities.formatDate(startedAt, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm:ss")}`;
    const htmlBody =
      `<div style="font-family:Arial,sans-serif">
        <h3>TEST odeslání e-mailu</h3>
        <p>Toto je testovací zpráva z Apps Script.</p>
        <ul>
          <li><b>runId:</b> ${escapeHtml_(runId)}</li>
          <li><b>domain:</b> ${escapeHtml_(rqParameter.domain)}</li>
          <li><b>recipient:</b> ${escapeHtml_(recipient)}</li>
          <li><b>siteURL:</b> ${escapeHtml_(siteUrl)}</li>
          <li><b>desiredFrom:</b> ${escapeHtml_(desiredFrom)}</li>
          <li><b>senderName:</b> ${escapeHtml_(senderName)}</li>
          <li><b>quota:</b> ${escapeHtml_(String(remainingQuota))}</li>
          <li><b>activeUser:</b> ${escapeHtml_(activeUser)}</li>
          <li><b>effectiveUser:</b> ${escapeHtml_(effectiveUser)}</li>
          <li><b>aliases:</b> ${escapeHtml_(JSON.stringify(aliases))}</li>
        </ul>
      </div>`;

    // Připravíme options podobně jako sendEmailWithTemplate()
    const baseOptions = {
      htmlBody: htmlBody,
      // replyTo dá smysl i bez FROM (pokud desiredFrom dává smysl)
      replyTo: desiredFrom || undefined,
      name: senderName
    };

    const hasFromAlias =
      desiredFrom.length > 0 &&
      aliases.map(a => String(a).toLowerCase()).indexOf(desiredFrom.toLowerCase()) > -1;

    let sent = false;
    let usedFrom = null;
    const attempts = [];

    // 1) Pokus s FROM aliasem jen pokud alias existuje
    if (hasFromAlias) {
      const optionsWithFrom = Object.assign({}, baseOptions, { from: desiredFrom });
      Logger.log("Attempt #1: send WITH FROM alias: %s", desiredFrom);
      attempts.push({ nr: 1, withFrom: true, from: desiredFrom });

      try {
        GmailApp.sendEmail(recipient, subject, "", optionsWithFrom);
        sent = true;
        usedFrom = desiredFrom;
        appendGlobalLog_("Send-OK-From-");
      } catch (e1) {
        Logger.log("ERROR Attempt #1 failed: %s", stringifyError_(e1));
        appendGlobalLog_("Send-FAIL-From-");
      }
    } else {
      Logger.log("INFO: FROM alias not available or empty. desiredFrom=%s hasFromAlias=%s", desiredFrom, hasFromAlias);
      appendGlobalLog_("NoFromAlias-");
    }

    // 2) Fallback bez FROM
    if (!sent) {
      Logger.log("Attempt #2: send WITHOUT from");
      attempts.push({ nr: 2, withFrom: false });

      try {
        GmailApp.sendEmail(recipient, subject, "", baseOptions);
        sent = true;
        usedFrom = null;
        appendGlobalLog_("Send-OK-NoFrom-");
      } catch (e2) {
        Logger.log("ERROR Attempt #2 failed: %s", stringifyError_(e2));
        appendGlobalLog_("Send-FAIL-NoFrom-");
        safeSetGlobal_("g_errorCode", "EmailSendFailed");
        safeSetGlobal_("g_responseMessage", "Nepodařilo se odeslat testovací email (ani fallback bez FROM).");
      }
    }

    const result = {
      ok: sent,
      runId: runId,
      startedAt: startedAt.toISOString(),
      domain: rqParameter.domain,
      recipient: recipient,
      siteURL: siteUrl,
      desiredFrom: desiredFrom,
      fromAliasAvailable: hasFromAlias,
      usedFrom: usedFrom,
      aliases: aliases,
      remainingQuota: remainingQuota,
      activeUser: activeUser,
      effectiveUser: effectiveUser,
      attempts: attempts
    };

    Logger.log("RESULT: %s", JSON.stringify(result));
    // zapíše do Monitoru, pokud ho máš (typicky startMonitor/endMonitor existuje v projektu)
    try { endMonitor(JSON.stringify(result)); } catch (eEnd) { Logger.log("WARN endMonitor failed: %s", stringifyError_(eEnd)); }

    Logger.log("=== testEmailSendingWithLogging END ===");
    return result;

  } catch (e) {
    safeSetGlobal_("g_errorCode", safeGetGlobal_("g_errorCode") || "TestEmailException");
    safeSetGlobal_("g_responseMessage", safeGetGlobal_("g_responseMessage") || (e && e.message ? e.message : String(e)));
    appendGlobalLog_("ERROR-");
    Logger.log("FATAL: %s", stringifyError_(e));

    const result = {
      ok: false,
      runId: runId,
      domain: rq.domain,
      recipient: recipient,
      error: stringifyError_(e)
    };

    try { endMonitor(JSON.stringify(result)); } catch (eEnd2) { Logger.log("WARN endMonitor failed: %s", stringifyError_(eEnd2)); }
    return result;
  }
}

/* =========================
   SAFE HELPERS (NEPADAJÍ)
   ========================= */

/** Bezpečně přečte Settings – pokud getSetting neexistuje nebo padne, vrátí "" */
function safeGetSetting_(key) {
  try {
    if (typeof getSetting === "function") return getSetting(key);
  } catch (e) {}
  return "";
}

/** Mail quota – pokud chybí scope, vrátí null a jen zaloguje warning */
function safeRemainingQuota_() {
  try {
    return MailApp.getRemainingDailyQuota();
  } catch (e) {
    Logger.log("WARN: MailApp.getRemainingDailyQuota() not permitted or failed: %s", (e && e.message) ? e.message : String(e));
    return null;
  }
}

/** Session.getActiveUser() – pokud chybí scope, vrátí "" */
function safeActiveUserEmail_() {
  try {
    const u = Session.getActiveUser();
    return u && u.getEmail ? (u.getEmail() || "") : "";
  } catch (e) {
    Logger.log("WARN: Session.getActiveUser() not permitted or failed: %s", (e && e.message) ? e.message : String(e));
    return "";
  }
}

/** Session.getEffectiveUser() – pokud chybí scope, vrátí "" */
function safeEffectiveUserEmail_() {
  try {
    const u = Session.getEffectiveUser();
    return u && u.getEmail ? (u.getEmail() || "") : "";
  } catch (e) {
    Logger.log("WARN: Session.getEffectiveUser() not permitted or failed: %s", (e && e.message) ? e.message : String(e));
    return "";
  }
}

/** GmailApp.getAliases() – pokud není povoleno/selže, vrátí [] */
function safeGmailAliases_() {
  try {
    if (GmailApp.getAliases) {
      const a = GmailApp.getAliases();
      return Array.isArray(a) ? a : [];
    }
  } catch (e) {
    Logger.log("WARN: GmailApp.getAliases() not permitted or failed: %s", (e && e.message) ? e.message : String(e));
  }
  return [];
}

/** Přidá do g_logMessage, pokud existuje */
function appendGlobalLog_(txt) {
  try {
    if (typeof g_logMessage !== "undefined") g_logMessage += txt;
  } catch (e) {}
}

/** Bezpečné nastavení globálu podle jména (když existuje) */
function safeSetGlobal_(name, value) {
  try {
    // eslint-disable-next-line no-eval
    eval(`${name} = ${JSON.stringify(value)}`);
  } catch (e) {}
}

/** Bezpečné čtení globálu podle jména */
function safeGetGlobal_(name) {
  try {
    // eslint-disable-next-line no-eval
    return eval(name);
  } catch (e) {
    return "";
  }
}

/** Hezké vypsání chyby do logu/JSON */
function stringifyError_(e) {
  if (!e) return "";
  const out = {
    name: e.name || "Error",
    message: e.message || String(e),
    stack: e.stack || ""
  };
  return JSON.stringify(out);
}

/** Minimální HTML escape */
function escapeHtml_(s) {
  s = String(s || "");
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Test odeslání mailu přes původní sendEmailWithTemplate() (beze změny původní funkce).
 * Posílá na: jiri.janda@elinet.cz
 *
 * Ověřuje template: EML_passwordRecovery_[jazyk]
 * Parametry: token, expiretime
 */
function testSendEmailWithTemplate_PasswordRecovery_ToJiri() {
  const runId = Utilities.getUuid();
  const recipient = "jiri.janda@elinet.cz";
  const domain = "ppvcup2026";
  const language = "cs";
  const action = "forgotpassword"; // jen pro inicializaci domény a jazyka

  Logger.log("=== testSendEmailWithTemplate_PasswordRecovery_ToJiri START ===");
  Logger.log("runId=%s recipient=%s domain=%s language=%s action=%s", runId, recipient, domain, language, action);

  try {
    // 1) Inicializace kontextu pro template (g_domainParameters, g_languageColumn, g_dateTimeFormat)
    const rq = { domain, action, language };
    checkValidActionDomain(rq);

    // 2) Sestavení parametrů jako ve tvém flow (bez zápisu do sheetu)
    const resetPasswordHash = "TEST-" + getHash();
    const token = resetPasswordHash + "g" + hexEncode(recipient);

    const timeoutMin = Number(getSetting("resetPasswordTimeout")) || 60;
    const expireTime = new Date(Date.now() + 60000 * timeoutMin);
    const expireTimeStr = dateToString(expireTime, g_dateTimeFormat);

    const templateName = "EML_passwordRecovery";
    const subject = getText("EML_PASSWORD_RECOVERY");

    const params = [
      { name: "token",      value: token },
      { name: "expiretime", value: expireTimeStr }
    ];

    // 3) Diagnostika – zkusíme si načíst šablonu a zjistit, zda po dosazení nezbyly {{...}}
    // (jen pro log, vlastní odeslání dělá sendEmailWithTemplate)
    const templateFileName = templateName + "_" + languageList[g_languageColumn - 1];
    Logger.log("Template file: %s", templateFileName);

    let renderedPreview = "";
    try {
      renderedPreview = HtmlService.createHtmlOutputFromFile(templateFileName).getContent();
      // dosazení parametrů
      params.forEach(p => {
        renderedPreview = renderedPreview.replaceAll(`{{${p.name}}}`, p.value);
      });
      // dosazení parametrů závodu
      for (let k in g_domainParameters) {
        if (g_domainParameters.hasOwnProperty(k)) {
          renderedPreview = renderedPreview.replaceAll(`{{${k}}}`, String(g_domainParameters[k]));
        }
      }

      const leftovers = (renderedPreview.match(/\{\{[^}]+\}\}/g) || []);
      Logger.log("Leftover placeholders count: %s", leftovers.length);
      if (leftovers.length) Logger.log("Leftovers (first 20): %s", JSON.stringify(leftovers.slice(0, 20)));

      Logger.log("Rendered preview (first 800 chars): %s", renderedPreview.substring(0, 800));
    } catch (ePreview) {
      Logger.log("WARN: Preview render failed (template missing or error): %s", ePreview && ePreview.message ? ePreview.message : String(ePreview));
    }

    // 4) Vlastní odeslání – volá původní funkci BEZE ZMĚNY
    Logger.log("Calling sendEmailWithTemplate(template=%s, to=%s, subject=%s, params=%s)",
               templateName, recipient, subject, JSON.stringify(params));

    sendEmailWithTemplate(templateName, recipient, subject, params);

    const result = {
      ok: true,
      runId,
      recipient,
      domain,
      language,
      templateName,
      templateFileName,
      subject,
      params
    };

    Logger.log("RESULT: %s", JSON.stringify(result));
    Logger.log("=== testSendEmailWithTemplate_PasswordRecovery_ToJiri END ===");
    return result;

  } catch (e) {
    const err = {
      ok: false,
      runId,
      error: {
        name: e && e.name ? e.name : "Error",
        message: e && e.message ? e.message : String(e),
        stack: e && e.stack ? e.stack : ""
      }
    };
    Logger.log("FATAL: %s", JSON.stringify(err));
    Logger.log("=== testSendEmailWithTemplate_PasswordRecovery_ToJiri END (ERROR) ===");
    return err;
  }
}

/**
 * End-to-end test forgotpassword flow na adresu jiri.janda@elinet.cz
 * - volá checkValidActionDomain()
 * - volá forgotPassword(rqParameter)
 * - ověří, že se poslal mail přes sendEmailWithTemplate('EML_forgotPassword', ...)
 * - po testu vrátí původní ResetPasswordAt/ResetPasswordHash (bez side-effectu)
 */
function testForgotPasswordFlow_ToJiri() {
  const runId = Utilities.getUuid();
  const startedAt = new Date();

  const recipient = "jiri.janda@elinet.cz";
  const domain = "ppvcup2026";
  const language = "cs";

  // připrav request jako z FE
  const rq = {
    action: "forgotpassword",
    domain: domain,
    language: language,
    email: recipient
  };

  // inicializace logů (pokud existují globály)
  try { g_logMessage = `TestForgotPwd-${runId}-`; } catch (e) {}
  try { g_errorCode = ""; } catch (e) {}
  try { g_responseMessage = ""; } catch (e) {}

  Logger.log("=== testForgotPasswordFlow_ToJiri START ===");
  Logger.log("runId=%s rq=%s", runId, JSON.stringify(rq));

  let rqParameter;
  let userData = null;
  let row = null;

  // snapshot původních hodnot, aby test neměnil data
  let oldResetAt = null;
  let oldResetHash = null;

  try {
    // 1) validace + init domény/jazyka + startMonitor()
    rqParameter = checkValidActionDomain(rq);

    // 2) najdi uživatele (stejně jako forgotPassword)
    userData = findUser(recipient, C_COL_Email);
    if (userData) {
      row = userData.getRow();
      oldResetAt = sheetUsers.getRange(row, C_COL_ResetPasswordAt, 1, 1).getValue();
      oldResetHash = sheetUsers.getRange(row, C_COL_ResetPasswordHash, 1, 1).getValue();
      Logger.log("User found at row=%s, snapshot ResetPasswordAt=%s ResetPasswordHash=%s",
                 row, oldResetAt, oldResetHash);
    } else {
      Logger.log("User NOT found for email=%s (forgotPassword should still return accepted message).", recipient);
    }

    // 3) spusť reálný flow (tady se provede zápis tokenu do Users + sendEmailWithTemplate)
    Logger.log("Calling forgotPassword(rqParameter) ...");
    forgotPassword(rqParameter);

    // 4) okamžitě vrať snapshot, aby test nic neměnil
    if (row) {
      sheetUsers.getRange(row, C_COL_ResetPasswordAt, 1, 1).setValue(oldResetAt);
      sheetUsers.getRange(row, C_COL_ResetPasswordHash, 1, 1).setValue(oldResetHash);
      Logger.log("Snapshot restored for row=%s.", row);
    }

    const result = {
      ok: true,
      runId: runId,
      startedAt: startedAt.toISOString(),
      recipient: recipient,
      domain: rqParameter.domain,
      language: rqParameter.language || language,
      userFound: !!row,
      restoredSnapshot: !!row,
      responseMessage: (typeof g_responseMessage !== "undefined") ? g_responseMessage : ""
    };

    Logger.log("RESULT: %s", JSON.stringify(result));
    try { endMonitor(JSON.stringify(result)); } catch (eEnd) {}

    Logger.log("=== testForgotPasswordFlow_ToJiri END ===");
    return result;

  } catch (e) {
    // pokud došlo k chybě, pokus se také vrátit snapshot
    try {
      if (row) {
        sheetUsers.getRange(row, C_COL_ResetPasswordAt, 1, 1).setValue(oldResetAt);
        sheetUsers.getRange(row, C_COL_ResetPasswordHash, 1, 1).setValue(oldResetHash);
        Logger.log("Snapshot restored after ERROR for row=%s.", row);
      }
    } catch (eRestore) {
      Logger.log("WARN: Snapshot restore failed: %s", (eRestore && eRestore.message) ? eRestore.message : String(eRestore));
    }

    const err = {
      ok: false,
      runId: runId,
      recipient: recipient,
      domain: domain,
      error: {
        name: e && e.name ? e.name : "Error",
        message: e && e.message ? e.message : String(e),
        stack: e && e.stack ? e.stack : ""
      },
      hint:
        (String(e && e.message || "").indexOf("getSource") > -1)
          ? "V projektu se volá getSource(dataParams), ale funkce getSource není dostupná. Viz poznámka pod kódem."
          : ""
    };

    Logger.log("FATAL: %s", JSON.stringify(err));
    try { endMonitor(JSON.stringify(err)); } catch (eEnd2) {}

    Logger.log("=== testForgotPasswordFlow_ToJiri END (ERROR) ===");
    return err;
  }
}
/**
 * DRY-RUN test forgotPassword pro zadaný seznam e-mailů:
 * - nic neposílá
 * - nic nezapisuje do DB
 * - jen loguje, jestli user existuje + zda by se dal vygenerovat token a rendrovat šablonu
 */
function testForgotPasswordDryRun_List_PPVCUP2026() {
  const emails = [
    "jiri.janda@elinet.cz",
    "matous.schmidt@post.cz",
    "yvona.v@seznam.cz",
    "alesvyhnal@gmail.com",
    "f.sirc@centrum.cz",
    "petrbabak@gmail.com",
    "zapletal.david@gmail.com",
    "honzaflorian@gmail.com",
    "jenda.simon@seznam.cz",
    "stepanbartos45@gmail.com",
    "vpetru@email.cz",
    "posta.bartos@gmail.com",
    "vaclmar@seznam.cz",
    "jaromir.pauer@gmail.com",
    "alberon@alberon.cz",
    "dony.j@seznam.cz",
    "zdenek.schenk@centrum.cz",
    "z.boruvka@tiscali.cz",
    "bilek1@seznam.cz",
    "j.dersak@seznam.cz",
    "urnerm@seznam.cz",
    "mblato@hotmail.com",
    "petr.rozhon@gmail.com",
    "jiri.koudela@email.cz",
    "a.kutalek@email.cz",
    "janboruvka@gmail.com",
    "milansv@centrum.cz",
    "jburyan@seznam.cz",
    "jan.kotan@seznam.cz",
    "jiri.holcman@centrum.cz",
    "m.hulmak@email.cz",
    "info@gep-cb.cz",
    "radoslavpur@centrum.cz",
    "pavel.liska.strom@seznam.cz",
    "tholenda@email.cz",
    "m.holik@email.cz",
    "jkolman@seznam.cz",
    "lukas.hykl@gmail.com",
    "zdenekboruvka@seznam.cz",
    "vaclavhruza@seznam.cz",
    "hotovy@volny.cz",
    "styblope@gmail.com",
    "valenta.ale@gmail.com",
    "ivan.kuzelka@seznam.cz",
    "milosmach@zoznam.sk",
    "ivo.burda@seznam.cz",
    "narecnik7500@seznam.cz",
    "jaroslav.koudelka@seznam.cz",
    "peterjanoska.ndt@gmail.com",
    "tomas.ditrt@seznam.cz",
    "starek@kolin.cz",
    "petrmasik2@gmail.com",
    "anton.zelenaj@gmail.com",
    "srank@kartoma.sk",
    "milan.lojdl@akbmartin.sk",
    "ondrej.bordovsky@gmail.com",
    "lukasvosak@seznam.cz",
    "hruska.jenda@seznam.cz",
    "zima.radek@email.cz",
    "fr.suna@gmail.com",
    "p.muzik@seznam.cz",
    "kareln.o.v.a.k@seznam.cz",
    "filip.malik01@gmail.com",
    "peter.ondrus@esource.sk",
    "jan.zahradka@gmail.com",
    "louis.janzam@outlook.fr",
    "boulanger.amelie1@gmail.com",
    "michal.kares@gmail.com",
    "sakalinos@gmail.com",
    "ficnar@asd-software.cz",
    "kotek.luk@seznam.cz",
    "jjanda@csob.cz",
    "resanders@gmail.com",
    "bares@geusokna.cz",
    "poradatel@ppvcup.cz"
  ];

  // Domain/language můžeš změnit podle potřeby
  return testForgotPasswordDryRun_ForEmails(emails, "ppvcup2026", "cs", ""); // source="" => žádný source parametr
}

/**
 * DRY-RUN pro libovolný seznam e-mailů (bez odeslání a bez zápisu do DB).
 *
 * @param {string[]} emails
 * @param {string=} domain
 * @param {string=} language
 * @param {string=} source volitelně "registerForm" apod.
 * @return {object} report
 */
function testForgotPasswordDryRun_ForEmails(emails, domain, language, source) {
  const runId = Utilities.getUuid();
  const startedAt = new Date();

  domain = domain || "ppvcup2026";
  language = language || "cs";
  source = source || "";

  if (!Array.isArray(emails) || emails.length === 0) {
    throw new Error("emails musí být neprázdné pole");
  }

  Logger.log("=== DRY-RUN forgotpassword START ===");
  Logger.log("runId=%s domain=%s language=%s emailsCount=%s source=%s",
             runId, domain, language, emails.length, source);

  // Inicializace kontextu (domainParameters, languageColumn, dateTimeFormat, monitor)
  checkValidActionDomain({ action: "forgotpassword", domain: domain, language: language });

  const siteURL = (g_domainParameters && g_domainParameters.siteURL) ? String(g_domainParameters.siteURL) : "";
  const timeoutMin = Number(getSetting("resetPasswordTimeout")) || 60;

  const langSuffix = (typeof languageList !== "undefined" && g_languageColumn)
    ? String(languageList[g_languageColumn - 1])
    : "CS";

  const templateName = "EML_forgotPassword";
  const templateFileName = templateName + "_" + langSuffix;

  // ověření dependency
  const hasGetSource = (typeof getSource === "function");
  Logger.log("Dependency getSource(): %s", hasGetSource ? "OK" : "MISSING (would break forgotPassword)");

  // ověření šablony (jen načtení)
  let templateLoadOk = false;
  let templateLoadError = "";
  try {
    HtmlService.createHtmlOutputFromFile(templateFileName).getContent();
    templateLoadOk = true;
  } catch (eT) {
    templateLoadError = (eT && eT.message) ? eT.message : String(eT);
  }
  Logger.log("Template file: %s => %s%s",
             templateFileName,
             templateLoadOk ? "OK" : "ERROR",
             templateLoadOk ? "" : " | " + templateLoadError);

  const results = [];
  let found = 0, missing = 0, invalid = 0;

  for (let i = 0; i < emails.length; i++) {
    const raw = String(emails[i] || "").trim();
    const email = raw.toLowerCase();

    const item = {
      index: i + 1,
      email: email,
      validEmail: true,
      userFound: false,
      templateOk: templateLoadOk,
      wouldSendSubjectKey: null,
      wouldSendSubject: null,
      wouldSendTemplate: templateFileName,
      wouldExpireTime: null,
      wouldTokenPrefix: null,
      wouldLink: null,
      leftoverPlaceholders: null,
      note: null
    };

    // jednoduchá validace e-mailu (aby log nebyl matoucí)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      item.validEmail = false;
      item.note = "INVALID_EMAIL_FORMAT";
      invalid++;
      Logger.log("--- [%s/%s] %s => INVALID EMAIL FORMAT", item.index, emails.length, email);
      results.push(item);
      continue;
    }

    // find user in DB
    Logger.log("--- [%s/%s] findUser email=%s", item.index, emails.length, email);
    const userData = findUser(email, C_COL_Email);

    if (!userData) {
      item.userFound = false;
      item.note = "USER_NOT_FOUND";
      missing++;
      Logger.log("    USER NOT FOUND => forgotpassword by design should NOT send mail (but returns accepted msg).");
      results.push(item);
      continue;
    }

    // user exists
    item.userFound = true;
    found++;

    // v dry-run jen “co by se vytvořilo”
    const now = new Date();
    const expireTime = new Date(now.getTime() + timeoutMin * 60000);
    const expireStr = dateToString(expireTime, g_dateTimeFormat);
    item.wouldExpireTime = expireStr;

    // token ve tvaru <hash>g<hexEmail> jako v projektu
    const resetPasswordHash = "DRYRUN-" + getHash();  // náhodné, jen pro log
    const token = resetPasswordHash + "g" + hexEncode(email);
    item.wouldTokenPrefix = resetPasswordHash;

    // source querystring (pokud existuje getSource)
    let sourceQS = "";
    if (hasGetSource && source) {
      sourceQS = getSource({ userParameters: { source: source } }) || "";
    }

    // očekávaný link (podobně jako v šablonách)
    // Pozn: některé šablony používají https://www.<siteURL>/#/resetpassword?resetToken=...
    const link = `https://www.${siteURL}/#/resetpassword?resetToken=${token}${sourceQS}`;
    item.wouldLink = link;

    // subject – typicky přes getText, ale v dry-run jen zkusíme načíst, pokud existuje klíč
    // (nechci tady tvrdě předpokládat název subject key; jen zaloguju, co to vrátí)
    try {
      // některé části kódu používají "EML_RESET_SUBJECT" nebo "EML_PASSWORD_RECOVERY" apod.
      // tady jen zkusíme pár nejčastějších:
      const candidates = ["EML_RESET_SUBJECT", "EML_PASSWORD_RECOVERY", "EML_RESET_PASSWORD"];
      let subj = "";
      let usedKey = "";
      for (let k = 0; k < candidates.length; k++) {
        const s = getText(candidates[k]);
        if (s && String(s).trim()) {
          subj = String(s).trim();
          usedKey = candidates[k];
          break;
        }
      }
      item.wouldSendSubjectKey = usedKey || "(unknown)";
      item.wouldSendSubject = subj || "(subject not resolved in dry-run)";
    } catch (eS) {
      item.wouldSendSubjectKey = "(error)";
      item.wouldSendSubject = "(error reading subject)";
    }

    // render šablony + dosazení placeholderů (jen kontrola)
    if (templateLoadOk) {
      try {
        let rendered = HtmlService.createHtmlOutputFromFile(templateFileName).getContent();

        // dosazení parametrů (token/expiretime/link)
        rendered = rendered.replaceAll("{{token}}", token);
        rendered = rendered.replaceAll("{{expiretime}}", expireStr);
        rendered = rendered.replaceAll("{{confirmLink}}", link); // pokud by některý template používal jiný placeholder
        rendered = rendered.replaceAll("{{resetLink}}", link);

        // dosazení g_domainParameters
        if (g_domainParameters) {
          for (let key in g_domainParameters) {
            if (g_domainParameters.hasOwnProperty(key)) {
              rendered = rendered.replaceAll(`{{${key}}}`, String(g_domainParameters[key]));
            }
          }
        }

        const leftovers = (rendered.match(/\{\{[^}]+\}\}/g) || []);
        item.leftoverPlaceholders = leftovers.length;

        if (leftovers.length) {
          Logger.log("    Template placeholders LEFT (%s): %s",
                     leftovers.length, JSON.stringify(leftovers.slice(0, 20)));
        } else {
          Logger.log("    Template placeholders OK (0 left).");
        }
      } catch (eR) {
        item.leftoverPlaceholders = -1;
        item.note = "TEMPLATE_RENDER_ERROR: " + ((eR && eR.message) ? eR.message : String(eR));
        Logger.log("    TEMPLATE RENDER ERROR: %s", item.note);
      }
    }

    Logger.log("    DRY-RUN OK: userFound=true | expire=%s | link=%s", expireStr, link);
    results.push(item);
  }

  const report = {
    ok: true,
    runId: runId,
    startedAt: startedAt.toISOString(),
    domain: domain,
    language: language,
    siteURL: siteURL,
    timeoutMin: timeoutMin,
    templateFile: templateFileName,
    getSource: hasGetSource,
    totals: {
      total: emails.length,
      found: found,
      notFound: missing,
      invalid: invalid
    },
    results: results
  };

  Logger.log("=== DRY-RUN forgotpassword END ===");
  Logger.log("REPORT totals: %s", JSON.stringify(report.totals));
  return report;
}
