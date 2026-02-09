# Review notes (2026-02-05)

Poznámky z rychlé prověrky: funkční chyby + zrychlení (bez bezpečnostních témat).

## Top 5 (priorita)

1) **Implicitní globál `responseArray` v `doGet.js`**
   - Výskyt: `doGet.js:35` a další (použití bez `let/const`)
   - Dopad: náhodné “prolínání” hodnot mezi voláními, hůř reprodukovatelné bugy.
   - Fix: deklarovat `let responseArray = []` v bloku, kde se plní.

2) **Fallback jazyka (`language`) v `common.js:checkValidActionDomain()`**
   - Výskyt: `common.js:138` (`g_languageColumn = languageList.indexOf(...) + 1`)
   - Dopad: při neznámém jazyku vyjde `g_languageColumn = 0` a `getText()` pak může vracet špatný sloupec (klíč místo textu).
   - Fix: když `indexOf(...) === -1`, fallback na `CS` (sloupec 1).

3) **Chybné/neočekávané stránkování v `doGet.js:applyOffsetLimit()`**
   - Výskyt: `doGet.js:169`
   - Dopad: `slice(-...)` stránkuje “od konce” a `offset=0` neprojde regexem (`^[1-9]`), takže nejde běžné stránkování.
   - Fix: `offset>=0`, `limit>=1`, `slice(offset, offset+limit)`.

4) **Překlep `staus` místo `status` v registraci**
   - Výskyt: `doPost.js:110`
   - Dopad: status se vůbec nenastaví → nekonzistentní filtrování podle `status` v dalších částech.
   - Fix: přejmenovat `staus` → `status`.

5) **Zrychlení lookupu uživatele (`findUser`)**
   - Výskyt: `common.js:29`
   - Dopad: opakované `createTextFinder(...).findNext()` je drahé při seznamech / opakovaných voláních.
   - Fix (low-effort): `matchEntireCell(true)` + normalizace e-mailu (`trim().toLowerCase()`).
   - Fix (high-impact): cachovaný index (Map `email -> row`, `token -> row`) pro daný request nebo krátkodobě přes `CacheService`.

## Další poznámky (nižší priorita)

- `doPost.js` / `doGet.js`: sjednotit typ `responseData` (ne `JSON.stringify` uvnitř handlerů; stringify až na konci).
- `racerManagement.js`: deklarovat proměnné (`let/const`) místo implicitních globálů.
- `constants.js`: zvážit cachování `stdTexts/settingsParams/racesData/userAttributesData` (čtení sheetů) přes `CacheService` pro snížení latence.

## AlaSQL / SUPERSQL – použití a výkon (2026-02-05)

### Kde se používá

- `common.js:123` – výběr `params` pro doménu z `racesData` přes `SUPERSQL(... WHERE code = ?)`
- `common.js:170` – čtení `userAttributesData` přes `SUPERSQL("SELECT ... FROM ?")`
- `doGet.js:95` – `getRacerList()` používá `SUPERSQL("SELECT P.email, P.parameters FROM ?")`
- `doGet.js:206` – `getSoaringData()` používá `SUPERSQL("SELECT P.email, P.parameters FROM ?")`
- `emailSend.js:9` – výběr e-mailů podle `sendEmail='Y'` přes `SUPERSQL(... WHERE P.sendEmail = 'Y')`

### Proč to může být pomalé

- `SUPERSQL()` vždy převádí 2D range na `Array<Object>` (`arrayToObjectOfArrays`), lowercasuje hlavičky a vytváří spoustu nových objektů.
- `alasql(sql, ...)` má overhead (parsing SQL + vyhodnocení) i pro jednoduché `SELECT`/`WHERE`.
- U větších tabulek je často rychlejší prostý průchod polem v JS než “in-memory SQL”.

### Drop-in náhrady (bez změny chování)

1) `doGet.js:getRacerList()` (nahradit `SUPERSQL(...)`):

   - Teď: vytáhne `usersData` a pak z něj udělá `superSQL`, kde jsou jen `email` a `parameters`.
   - Náhrada: iteruj rovnou `usersData.slice(1)` (bez hlavičky) a používej indexy `[0]` (email) a `[1]` (parameters).

   Pseudokód:
   - `const users = sheetUsers.getRange(1, 1, sheetUsers.getLastRow(), 2).getValues();`
   - `for (const [email, parametersJson] of users.slice(1)) { ... }`

2) `doGet.js:getSoaringData()` (stejný pattern jako výše):

   - Náhrada: identická jako u `getRacerList()`; jen jiný filtr (doména + gliderClass).

3) `common.js:checkValidActionDomain()` (doménové parametry z `racesData`):

   - Teď: `SUPERSQL("... WHERE code = ?", racesData, rqParameter.domain)` a čte `superSQL[1][0]`.
   - Náhrada: `racesData.slice(1).find(r => String(r[0]).toLowerCase() === rqParameter.domain)` a pak `JSON.parse(r[1])` (podle toho, jak je `Races` sheet uložený).

   Pozn.: tohle je dobrý kandidát na mikro-cache `Map` (code → parsed params) na dobu běhu requestu.

4) `emailSend.js` (výběr `sendEmail='Y'`):

   - Teď: `SUPERSQL(... WHERE P.sendEmail = 'Y', usersData)` – spoléhá na hlavičku se sloupcem `sendEmail`.
   - Náhrada: najdi index sloupce `sendEmail` v hlavičce a filtruj `row[sendEmailIdx] === 'Y'`.

5) `common.js:checkAndGetParameters()` (`SUPERSQL("SELECT ... FROM ?")` nad `userAttributesData`):

   - Tady AlaSQL reálně nic “neřeší” (je to jen SELECT bez WHERE) – dá se zrušit úplně:
     - `const rows = userAttributesData.slice(1);`
     - `for (const row of rows) { const code=row[0]; const type=row[1]; const attributes=row[2]; const name=row[3]; ... }`

### Kde čekat největší zrychlení

- Největší přínos: `doGet.js:getRacerList()` a `doGet.js:getSoaringData()` (volané pro web, pracují s potenciálně velkým seznamem userů).
- Střední přínos: `emailSend.js` (dle velikosti tabulky Users).
- Menší přínos: `checkValidActionDomain()` a `checkAndGetParameters()` (spíš mikro-optimalizace, ale pomůže to “cold” latenci).
