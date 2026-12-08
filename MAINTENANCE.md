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
| IP-08 | Datuma diapazons vaicājumos | Atlikts | Ieguvums mazāks par 1 ms pie pašreizējā apjoma |
| IP-09 | Drošības galvenes | Īstenots | Trīs galvenes un x-powered-by izslēgšana |
| IP-10 | Docker konteinerizācija | Īstenots | Vienāda vide jebkurā datorā, vienkārša palaišana |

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

### IP-10 "Docker konteinerizācija"
| Aspekts | Analīze |
|---|---|
| **Skartie faili** | Jauni: `Dockerfile`, `.dockerignore`, `docker-compose.yml`. Lietotnes kods nav mainīts; atjaunināta dokumentācija (`README.md`, `TESTING.md`, `CHANGELOG.md`, `MAINTENANCE.md`). |
| **Riski** | Datu zudums, dzēšot konteineru; PDF burti Linux vidē; nepareiza sīkdatnes `Secure` atzīme lokāli |
| **Mazināšana** | Datubāze atsevišķā sējumā; DejaVu fonts uzstādīts attēlā; `NODE_ENV=production` tikai aiz HTTPS |
| **Atcelšana** | Dzēst trīs jaunos failus, lokāla palaišana ar `npm start` paliek nemainīta |
| **Testi** | TESTING.md: 48–52 |
| **Lēmums** | Īstenots |

### Veidne nākamajām izmaiņām
Kopē tabulu no IP-05 un aizpildi tās pašas rindas: pamatojums, skartie faili, dati, riski, veiktspēja, drošība, atcelšanas plāns, testi, lēmums.

## 5. Veiktspējas rādītāji
Mērījumi veikti 2026-12-04 ar `node scripts/perf-db.js` un `node scripts/perf-http.js`.

### Datubāzes vaicājumi (100 000 darījumu, 50 darba vietas)
| Vaicājums | Bez indeksa (ms) | Ar indeksu (ms) | Indekss + diapazons (ms) |
|---|---|---|---|
| Mēneša kopsummas | 3.317 | 0.447 | 0.243 |
| Izdevumi pa kategorijām | 6.123 | 0.549 | 0.281 |
| Darījumu saraksts | 3.686 | 0.459 | 0.222 |

Izpildes plāns: bez indeksa `SCAN t`, ar indeksu `SEARCH t USING INDEX idx_tx_user_date (user_id=?)`; datuma diapazonam indekss tiek izmantots arī datuma robežām.

### HTTP atbildes laiki (500 darījumi mēnesī, 50 atkārtojumi)
| Pieprasījums | Vidēji (ms) | p95 (ms) | Izmērs (KB) |
|---|---|---|---|
| GET /api/transactions | 14.1 | 16.3 | 84.5 |
| GET /api/reports/monthly | 14.5 | 16.1 | 0.3 |
| GET /api/budgets | 13.3 | 16.4 | 0.0 |
| GET /api/categories | 14.3 | 16.3 | 0.7 |
| GET /api/reports/pdf | 89.8 | 105.5 | 58.7 |

### Secinājumi
- Indekss `idx_tx_user_date` samazināja mēneša kopsummu vaicājuma laiku no 3.317 ms uz 0.447 ms (7.4 reizes),
  jo SQLite vairs neskenē visu tabulu, bet meklē tikai apmeklētāja ierakstus.
- Pašreizējā vaicājuma forma `substr(transaction_date,1,7) = ?` neļauj indeksam izmantot datumu.
  Datuma diapazons ir ātrāks, bet absolūtais ieguvums ir 0.204 ms, tāpēc izmaiņa (IP-08) atlikta,
  līdz datu apjoms būtiski pieaugs.
- Lēnākais pieprasījums ir GET /api/reports/pdf (89.8 ms), kas ir pieņemams interaktīvai lietotnei.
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

## 8. Drošības apskats (2026-12-04)
| Joma | Pārbaude | Rezultāts |
|---|---|---|
| Atkarības | `npm audit`, `npm outdated` | 0 kritisku, 0 augstu, 0 vidēju un 0 zemu ievainojamību; novecojušu atkarību nav |
| SQL injekcija | Visi vaicājumi parametrizēti; `${}` SQL tekstā tikai `db.js` ar fiksētiem tabulu nosaukumiem | OK |
| XSS | `innerHTML` vietas pārbaudītas, lietotāja teksts iet caur `esc()`; krāsa validēta serverī | OK |
| Sīkdatne | `HttpOnly`, `SameSite=Lax`, `Secure` produkcijā; datubāzē tikai jaucējkods | OK |
| Datu izolācija | Katrs vaicājums ar `user_id`; cita ieraksta numurs atgriež 404 (TESTING.md, 33) | OK |
| Ievades ierobežojumi | JSON līdz 50 KB, validācija serverī, `CHECK` ierobežojumi datubāzē | OK |
| Ātruma ierobežojumi | 20 jaunas darba vietas stundā no IP, kopējais darba vietu limits | OK |
| Galvenes | `nosniff`, `DENY`, `Referrer-Policy: strict-origin-when-cross-origin`; `x-powered-by` izslēgts | OK |
| Noslēpumi repozitorijā | `git ls-files` nerāda `.db`, `.env`, `backups/` | OK |
| Kļūdu ziņojumi | Serveris atgriež vispārīgu tekstu, nevis steka izvadu | OK |
| Zināmais risks | Chart.js un fonti tiek ielādēti no ārējiem serveriem bez `integrity` pārbaudes | Pieņemts; uzlabojums: lokāli faili vai SRI |
