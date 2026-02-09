function testGetRacerManagement() {
  
  let e = {"parameter":{
                  "action": 'racermanagement',
                  "domain": "ppvcup2024"
                }
          };
  doGet(e);
}

function testGetSoaringData() {
  
  let e = {"parameter":{
                  "action": 'getsoaringdata',
                  "gliderClass": "club",
                  "domain": "ppvcup2024"
                }
          };
  doGet(e);
}

function testCheckEmailGet() {
  
  let e = {"parameter":{
                  "action": 'checkemail',
                  "email": "jiri.janda@elinet.cz",
                  "language":"cs"
                }
          };
  doGet(e);
}

function testGetRacerList()
{
  let e = {"parameter":{
                  "action": 'racerlist',
                  "domain": "ppvcup2026",
                  "language":"cs"
                }
          };
  doGet(e);
}
function testGetRacerListOne()
{
  let e = {"parameter":{
                  "action": 'racerlist',
                  "domain": "ppvcup2024",
                  "email": "SLAJER@seznam.cz",
                  "language":"cs"
                }
          };
  doGet(e);
}

function testGetNotesAll()
{
  let e = {"parameter":{
                  "action": 'notes',
                  //  "domain": "ppvcup2024",
                  //"language":"cs"
                }
          };
  doGet(e);
}
//  vraci omezeny seznam - limit - pocet zaznamu, offset - od kolikateho zaznamu
function testGetNotes()
{
    let e = {"parameter":{
                  "action": 'notes',
                  //  "domain": "ppvcup2024",
                  //"language":"cs",
                  limit:4,
                  //offset:2
                }
          };

  doGet(e);
}

function testGetDocumentList()
{
    let e = {"parameter":{
                  "action": 'documentlist'
                }
          };

  doGet(e);  
}

function testGetAll()
{
    let e = {"parameter":{
                  "action": 'getall',
                  "domain": "ppvcup2026",
                  "limit": "1000"
                }
          };

  doGet(e);  
}

function testDocumentManagement ()
{
   let e = {"parameter":{
                  "action": 'documentmanagement',
                  "token":  "7bfd4811a421274bef76479d8b0508d44acbb3ab851e4a97dba061c091e75ba2"
                }
          };

  log(doGet(e));
}

function testCheckToken()
{
  let parameter = {
    
    action: 'documentmanagement'
  }
  log(parameter)
  let rqParameter = checkValidActionDomain(parameter);  
  log(rqParameter)

  log(checkToken(rqParameter.token, rqParameter.action));
}



function testDrive()
{
  const base64 = 'VUxPxb1FTsONIFrDgUxPxb1Ow41DSCBLw5NExa4NClR5dG8gesOhbG/Fvm7DrSBrw7NkeSBkZWp0ZSBuYSBiZXpwZcSNbsOpLCBhbGUgZG9ixZllIHDFmcOtc3R1cG7DqSBtw61zdG8uDQoNCjEuICAgCQkgCSA2LiA1NDkwIDA1MjINCjIuIAkJIAkgNy4gMTIyMiA2MzIyDQozLiAJCSAJIDguIDUzNDUgMTkyMg0KNC4gNTAzMyA4NjQCQkgOS4gNTM5MiAxNzY0DQo1LiA0ODA1IDkyNjUJCTEwLiAzMTI0IDM3MzENCg0KKGthcmVsLnNsYWplckBnbWFpbC5jb20pDQoNCiogS2HFvmTDvSB6w6Fsb8W+bsOtIGvDs2QgbHplIHBvdcWw610IGplbiBqZWRub3UuDQoqIERhbMWhw60ga8OzZHkgbHplIHN0w6Fobm91dCBuYSBhZHJlc2UgaHR0cHM6Ly9nLmNvLzJzdg0KKiBEYXR1bSB2eWdlbmVyb3bDoW7DrSBrw7Nkxa86IDEwLiAxMC4gMjAyMy4=';
  //  Utilities.base64Decode(base64)
  const blob = Utilities.newBlob(base64, 'application/octet-stream', 'NejakeJmeno');
 
log(1)
  let parent = DriveApp.getRootFolder();
  log(parent);

  log(parent.createFolder('UserManagementDokumenty'));

  const newFile = DriveApp.createFile(blob);    
  log(newFile);
}