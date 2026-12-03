# Testēšanas rezultāti

| Nr. | Tests | Gaidāmais rezultāts | Rezultāts |
|---|---|---|---|
| 1 | Pievienot ienākumu ar derīgu summu un datumu | Darījums parādās sarakstā, bilance palielinās | ✅ Darījums parādījās; ienākumi un bilance palielinājās līdz 100.00 €. |
| 2 | Pievienot izdevumu ar derīgu summu un datumu | Darījums parādās sarakstā, bilance samazinās | ✅ Darījums parādījās; bilance samazinājās līdz 75.00 €. |
| 3 | Pievienot ar tukšu nosaukumu | Kļūdas ziņojums, darījums netiek saglabāts | ✅ Pārlūka obligātā lauka validācija apturēja iesniegšanu; darījums netika saglabāts. |
| 4 | Pievienot ar summu 0 | Kļūdas ziņojums | ✅ Pārlūka minimālās vērtības validācija apturēja iesniegšanu; darījums netika saglabāts. |
| 5 | Pievienot ar negatīvu summu | Kļūdas ziņojums | ✅ Pārlūka minimālās vērtības validācija noraidīja negatīvu summu; darījums netika saglabāts. |
| 6 | Labot darījumu | Izmaiņas redzamas sarakstā, plakātā un grafikā | ✅ Summa un nosaukums atjaunojās sarakstā, kategorijas plakātā un grafikā. |
| 7 | Dzēst darījumu | Darījums pazūd, summas atjaunojas | ✅ Darījums pazuda; izdevumi atjaunojās uz 0.00 €, bilance — uz 100.00 €, grafiks palika tukšs. |
| 8 | Kategoriju filtrs | Redzami tikai izvēlētās kategorijas darījumi | ✅ Pārtikas filtrā bija redzams tikai Pārtikas darījums. |
| 9 | Veida filtrs (ienākumi/izdevumi) | Redzami tikai attiecīgā veida darījumi | ✅ Ienākumu filtrā bija redzams tikai ienākuma darījums. |
| 10 | Meklēšana pēc nosaukuma | Redzami tikai atbilstošie darījumi | ✅ Daļēja nosaukuma meklēšana atrada atbilstošo darījumu. |
| 11 | Mēneša kopsummas pret sarakstu | Summas sakrīt ar darījumu sarakstu | ✅ Saraksta un pārskata summas sakrita: ienākumi 100.00 €, izdevumi 30.00 €. |
| 12 | Bilance | Bilance = ienākumi − izdevumi | ✅ Bilance bija 70.00 € (100.00 € − 30.00 €). |
| 13 | Budžeta atlikums | Atlikums = budžets − izdevumi | ✅ Pie 20.00 € budžeta un 30.00 € izdevumiem atlikums bija −10.00 €. |
| 14 | Budžeta pārsniegums | Josla kļūst sarkana, redzams "Pārsniegts par..." | ✅ Joslai bija `over` klase; rādīja “Pārsniegts par 10.00 €”. |
| 15 | Grafiks pēc darījuma pievienošanas/dzēšanas | Grafiks atjaunojas | ✅ Pēc izdevuma pievienošanas grafikā bija 30.00 €; pēc dzēšanas parādījās tukšā stāvokļa paziņojums. |
| 16 | Tukšs mēnesis (nav darījumu) | Parādās paziņojumi "Nav darījumu", nav kļūdu | ✅ Redzami paziņojumi par darījumu un izdevumu neesamību; kļūdu nebija. |
| 17 | Servera apturēšana | Parādās kļūdas paziņojums, lapa nesabrūk | ✅ Rādījās “Neizdevās ielādēt datus: Failed to fetch”; lapa palika attēlota. |
| 18 | Dzēst kategoriju ar darījumiem | Kļūdas ziņojums, kategorija paliek | ✅ Serveris atgrieza kļūdu; kategorija palika sarakstā. |
| 19 | Pievienot kategoriju ar esošu nosaukumu | Kļūdas ziņojums | ✅ Serveris atgrieza HTTP 409; tika parādīts “Šāda kategorija jau eksistē”. |
| 20 | PDF lejupielāde: fails atveras, garumzīmes un summas ir pareizas | PDF fails satur pārskatu ar latviešu burtiem un summām | ✅ Saite pieprasīja PDF ar `attachment` galveni; automatizētais pārlūks neuzrādīja lejupielādes notikumu. Atvērtajā PDF redzams kopsavilkums, top kategorija un darījumi; summas sakrīt ar lapu, ā/č/ē/ģ/ī/ķ/ļ/ņ/š/ū/ž un € redzami pareizi, ienākumi zaļi ar +, izdevumi sarkani ar −. Tukšā mēnesī redzams “Šim mēnesim nav darījumu.” |
| 21 | Rezerves kopija (`npm run backup`) | Mapē `backups` parādās fails | ✅ Izveidots `backups/finance_2026-12-02.db` (28 672 baiti). |
| 22 | Lapas izskats telefonā (F12 → ierīces režīms) | Izkārtojums pielāgojas vienai kolonnai | ❌ Izkārtojums pārslēdzās uz vienu kolonnu, bet saglabājās horizontāla pārplūde (`scrollWidth` 571 px, `clientWidth` 469 px). |
| 23 | Izveidot mērķi | Mērķis parādās sarakstā ar norādīto mērķa summu un 0.00 € uzkrājumu | Nav veikts |
| 24 | Pievienot naudu mērķim | Uzkrātā summa un progresa josla atjaunojas | Nav veikts |
| 25 | Izņemt vairāk nekā uzkrāts (kļūda) | Tiek parādīta kļūda; uzkrātā summa nemainās | Nav veikts |
| 26 | Mērķa sasniegšana | Sasniedzot mērķa summu, redzams 100% progress un paziņojums “Mērķis sasniegts!” | Nav veikts |
| 27 | Jauna kategorija ar izvēlētu ikonu un krāsu | Jaunā kategorija sarakstā un plakātā izmanto izvēlēto ikonu un krāsu | ✅ Pārlūkā priekšskatījums uzreiz mainījās; izvēlētā ikona un krāsa saglabājās kategorijas sarakstā un plakātā. |
| 28 | Kategorijas labošana | Saglabājot izmaiņas, kategorijas plakāts un grafika segments attēlo jauno krāsu | ✅ Pārlūkā krāsa atjaunojās kategorijas sarakstā un izdevumu grafikā. |
| 29 | Nederīga krāsa (kļūda) caur Postman | API atgriež HTTP 400 ar kļūdas ziņojumu; kategorija netiek saglabāta | ✅ Izolētā HTTP pārbaudē API atgrieza HTTP 400; nederīgā kategorija netika saglabāta. Postman manuāli netika izmantots. |
| 30 | Mēneša pārslēgšana ar bultiņām un režģi | Bultiņas maina mēnesi; režģis ļauj izvēlēties mēnesi un gadu, “Šis mēnesis” atgriež tagadni | ✅ Pārlūkā pārbaudītas bultiņas, gada/mēneša izvēle, “Šis mēnesis”, klikšķis ārpus režģa un Esc; šaurā skatā navigācija atradās zem logo. |
| 31 | Tukša darbvieta privātā logā | Jaunā sīkdatne izveido darbvietu ar 8 noklusējuma kategorijām un bez darījumiem | ✅ Izolētā servera testā ar atsevišķu sīkdatni bija 8 kategorijas un nebija darījumu. |
| 32 | Datu izolācija starp pārlūkiem | Privātajā darbvietā pievienots darījums nav redzams parastajā darbvietā | ✅ Ar divām sīkdatnēm darījumu saraksti un pārskati bija nodalīti; citu darbvietu budžeti un mērķi netika atgriezti. |
| 33 | Dzēst cita apmeklētāja darījumu | `DELETE /api/transactions/:id` atgriež 404; īpašnieka darījums paliek | ✅ Otras darbvietas dzēšanas pieprasījums atgrieza 404; īpašnieka darījums palika. |
| 34 | Notīrīt sīkdatni | Pēc sīkdatnes dzēšanas izveidojas jauna tukša darbvieta ar 8 noklusējuma kategorijām | ✅ Pieprasījums bez iepriekšējās sīkdatnes saņēma jaunu tokenu, 8 kategorijas un tukšu darījumu sarakstu. |

## Atrastās kļūdas
| Nr. | Apraksts | Statuss |
|---|---|---|
| 1 | Šaurā skatā lapas saturs pārplūst horizontāli, lai gan galvenais izkārtojums ir vienā kolonnā. | Atvērta |
| 2 | Servera validācija nepārbauda, vai darījuma veids atbilst izvēlētās kategorijas veidam. | Atvērta |
| 3 | Datuma validācija pārbauda formātu, bet ne kalendāra datuma derīgumu. | Atvērta |
