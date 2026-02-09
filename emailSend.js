function sendAllEmails()
{
  const usersData           = sheetUsers.getRange(1, 1, sheetUsers.getLastRow(), sheetUsers.getLastColumn()).getValues();

  checkValidActionDomain({
    domain: "ppvcup2024",
    action: "forgotpassword"});

  let superSQL = SUPERSQL(
    "SELECT P.email "+
    "FROM ? P "+
    "WHERE P.sendEmail = 'Y'", usersData);
  superSQL.shift(); //  odstranit hlavicku

  //  projdem parametry
  superSQL.forEach(function (userRow)
  {
    const emailAddress = userRow[0];//'slajer@seznam.cz';//  ;
    const resetPasswordHash = getHash();
    let userData = findUser(emailAddress, C_COL_Email);

    sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordAt, 1, 1).setValue(new Date());
    sheetUsers.getRange(userData.getRow(), C_COL_ResetPasswordHash, 1, 1).setValue(resetPasswordHash);

    const expireTime = new Date(new Date().valueOf() + 60000 * getSetting('resetPasswordTimeout'));

    sendEmailWithTemplate('EML_passwordRecovery', emailAddress, getText('EML_PASSWORD_RECOVERY'),
        [ { name: "token",            value: resetPasswordHash +'g'+ hexEncode(emailAddress) },  //  token je slozen z hashe a encoded emailu
          { name: "expiretime",       value: dateToString(expireTime, g_dateTimeFormat)}
        ]
      );
  });
}