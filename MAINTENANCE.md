# Uzturēšana

## 1. Uzturēšanas process
1. **Problēma vai ideja** tiek reģistrēta kā GitHub Issue ar etiķeti `bug` vai `change-request`.
2. **Izvērtēšana:** nosaka ietekmi (skat. 4. sadaļu) un prioritāti.
3. **Izstrāde** atsevišķā commitā vai zarā ar skaidru ziņojumu.
4. **Pārbaude:** atbilstošie testi no TESTING.md.
5. **Reģistrācija:** ieraksts CHANGELOG.md un statusa maiņa šajā failā.
6. **Rezerves kopija** pirms izmaiņām, kas skar datubāzi.

## 2. Problēmu žurnāls
Atrastās un labotās kļūdas ir sīki aprakstītas TESTING.md sadaļā "Atrastās kļūdas" (K-01 līdz K-08).

## 3. Izmaiņu pieprasījumi
| Nr. | Pieprasījums | Statuss | Lēmums |
|---|---|---|---|
| IP-01 | Uzkrājumu mērķi | Īstenots | Atsevišķa tabula, neietekmē bilanci |
| IP-02 | Kategoriju ikonas un krāsas | Īstenots | Divas jaunas kolonnas, migrācija |
| IP-03 | PDF CSV vietā | Īstenots | CSV maršruts aizstāts ar PDF |
| IP-04 | Lietotāju konti (pieteikšanās) | Atmests | Prasīja paroļu uzglabāšanu un augstāku risku, bet mērķis ir brīvi lietojama vietne |
| IP-05 | Privāta darba vieta katram apmeklētājam | Īstenots | Atrisina datu atdalīšanu bez pieteikšanās |
| IP-06 | Gada grafiks | Plānots | |
| IP-07 | Atkārtoti maksājumi | Plānots | |

## 4. Izmaiņu ietekmes analīze

### Piemērs: IP-05 "Privāta darba vieta katram apmeklētājam"
| Aspekts | Analīze |
|---|---|
| **Pamatojums** | Publiski pieejamā vietnē visi redzētu un dzēstu viens otra datus. Konti netika izvēlēti (IP-04). |
| **Skartie faili** | `db.js` (shēma un migrācija), `visitor.js` (jauns), `server.js`, visi `routes/*` (filtrs `user_id`), `public/app.js` (izsauc `/api/session`) |
| **Skartie dati** | Visās tabulās pievienota kolonna `user_id`. Tabula `categories` pārbūvēta, jo mainījās `UNIQUE` ierobežojums. |
| **Riski** | Datu zudums migrācijā; darba vietas zudums, dzēšot sīkdatni; masveida darba vietu veidošana |
| **Risku mazināšana** | Rezerves kopija pirms migrācijas; ierobežojums 20 jaunām darba vietām stundā no vienas IP un kopējais limits; neaktīvo dzēšana pēc 90 dienām |
| **Veiktspēja** | Katram pieprasījumam pievienots viens papildu vaicājums (`visitors`); izveidoti indeksi uz `user_id` |
| **Drošība** | Jauns uzbrukuma virsmas punkts ir sīkdatne: `HttpOnly`, `SameSite`, glabājas tikai jaucējkods; katrs vaicājums ar `user_id` |
| **Atcelšanas plāns** | Atjaunot datubāzes kopiju no `backups/` un `git revert` uz izmaiņu commitu |
| **Testi** | TESTING.md: 32–37 |
| **Lēmums** | Īstenots |

### Veidne nākamajām izmaiņām
Kopē tabulu no IP-05 un aizpildi tās pašas rindas: pamatojums, skartie faili, dati, riski, veiktspēja, drošība, atcelšanas plāns, testi, lēmums.

## 5. Veiktspējas rādītāji
Tiks aizpildīti pēc mērījumiem (nākamais solis).
| Rādītājs | Vērtība | Piezīme |
|---|---|---|
| `GET /api/transactions` atbildes laiks | | |
| `GET /api/reports/monthly` atbildes laiks | | |
| PDF ģenerēšanas laiks | | |
| Datubāzes faila izmērs | | |
| Ierakstu skaits tabulās | | |

## 6. Labās prakses principi
- Maza, skaidra izmaiņa katrā commitā ar aprakstošu ziņojumu
- Rezerves kopija pirms datubāzes izmaiņām
- Paroles un noslēpumi netiek glabāti repozitorijā; `.gitignore` izslēdz `node_modules`, `*.db`, `backups/`
- Atkarību pārbaude ar `npm audit` un `npm outdated`
- Katra izmaiņa tiek ierakstīta CHANGELOG.md un pārbaudīta ar testiem

## 7. Rezerves kopiju un atjaunošanas procedūra
1. Kopija: `npm run backup` (mape `backups/`).
2. Atjaunošana: apturēt serveri, aizstāt `finance.db` ar kopiju, palaist serveri.
3. Pārbaude: atvērt lietotni un salīdzināt ierakstu skaitu ar TESTING.md 45. testu.
