# Testēšana

## Testēšanas vide
- Operētājsistēma: Windows
- Node.js: pārliecinies, ka ir instalēta projekta izpildei nepieciešamā versija.
- Pārlūks: Google Chrome
- Testēšanas rīki: pārlūka izstrādātāju rīki (F12) un Postman
- Testēšana veikta, izmantojot lietotnes vietējo serveri un Docker vidē.
## Testēšanas metodes
Manuāli tika pārbaudīta lietotnes saskarne, pievienojot, labošanas un dzēšot dažāda veida ierakstus. Postman tika izmantots, lai pārbaudītu REST API derīgās un nederīgās ievades. Drošības testos tika pārbaudīta lietotāja ievade, datu izolācija, pieprasījumu lielums un sīkdatnes iestatījumi.

Testēšanas laikā tika pārbaudīts arī, vai lietotne darbojas atbilstoši desktopa un mobilo ierīču režīmā, kā arī pēc palaišanas ar Docker.
## Testu saraksts
### Darījumi
1. Pievienojot ienākumu 1200 euro kategorijā "Alga", tas parādās sarakstā un bilance palielinās par 1200 euro.
2. Pievienojot izdevumu 23,50 euro kategorijā "Pārtika", tas parādās sarakstā un bilance samazinās par 23,50 euro.
3. Ja darījuma nosaukums ir tukšs, lietotne parāda kļūdas ziņojumu un ierakstu nesaglabā.
4. Ja darījuma summa ir 0, lietotne parāda kļūdas ziņojumu.
5. Postman pieprasījums ar negatīvu summu atgriež HTTP atbildi 400.
6. Postman pieprasījums ar nederīgu datumu "2026-13-45x" atgriež HTTP atbildi 400.
7. Ja izdevumam tiek norādīta ienākumu kategorija, API pieprasījums atgriež HTTP atbildi 400.
8. Pievienojot 0,10 euro un 0,20 euro, kopējā summa tiek parādīta precīzi kā 0,30 euro.
9. Pēc darījuma summas labošana izmaiņas ir redzamas sarakstā, bilancē un grafikā.
10. Pēc darījuma dzēšanas tas pazūd, bet pārējās summas tiek automātiski pārrēķinātas.
11. Meklējot pēc nosaukuma, sarakstā tiek parādīti tikai atbilstošie ieraksti.
12. Izmantojot veida un kategorijas filtrus, sarakstā tiek parādīti tikai atbilstošie ieraksti.
### Kategorijas
13. Pievienojot jaunu kategoriju ar izvēlēto ikonu un krāsu, tā parādās panelī ar pareizo izskatu.
14. Mēģinot izveidot kategoriju ar jau esošu nosaukumu, lietotne parāda kļūdu un atgriež HTTP atbildi 409.
15. Pēc kategorijas ikonas vai krāsas labošanas izmaiņas ir redzamas plakātā un grafikā.
16. Mēģinot dzēst kategoriju, kas saistīta ar darījumiem, lietotne atgriež kļūdu un kategoriju patur.
17. Tukšu kategoriju var dzēst, un pēc dzēšanas tā vairs nav sarakstā.
18. Postman pieprasījums ar nederīgu krāsu "red" atgriež HTTP atbildi 400.
### Budžeti
19. Iestatot budžetu kategorijai, progresa josla un atlikums ir redzami panelī un sarakstā.
20. Kad izdevumi pārsniedz budžetu, progresa josla kļūst sarkana un tiek parādīts pārsniegums.
21. Kopējais budžets, kas attiecas uz visiem izdevumiem, ir redzams sarakstā.
22. Atkārtoti iestatot to pašu budžetu, ieraksts tiek aizstāts un dublikāts netiek izveidots.
23. Pēc budžeta dzēšanas tas pazūd no lietotnes.
### Mērķi
24. Izveidot mērķi ar vēlamo summu 800 euro, tas parādās ar sākotnējo progresa vērtību 0 procenti.
25. Pievienojot mērķim 150 euro, lietotne parāda progresa vērtību 19 procenti.
26. Mēģinot izņemt vairāk naudas nekā ir uzkrāts, lietotne parāda kļūdu un summa nemainās.
27. Sasniedzot mērķa summu, lietotne parāda ziņojumu "Mērķis sasniegts".
### Pārskati
28. Mēneša pārskata summas sakrīt ar datiem, kas parādīti darījumu sarakstā.
29. Pārbaudot janvāra pārskatu, salīdzinājumam ar iepriekšējo mēnesi pareizi tiek izmantots iepriekšējais gads.
30. Lejupielādējot PDF failu, tas atveras, un tajā ir pareizas latviešu garumzīmes un summas.
31. Ja mēnesī nav darījumu, pārskatā nav kļūdu, bet PDF fails ir derīgs ar tukšu saturu.
### Privātums un drošība
32. Atverot lietotni privātajā logā, tiek izveidota tukša darba vide ar noklusējuma kategorijām.
33. DELETE pieprasījumam ar cita apmeklētāja darījuma identifikatoru API atgriež 404, bet ieraksts paliek nemainīgs.
34. Darījumam norādot nosaukumu ar HTML attēla tagu, teksts tiek parādīts droši bez brīdinājuma izsaukšanas.
35. Meklēšanā ievadot "`' OR 1=1 --`", kļūda netiek parādīta un papildu dati netiek izgūti.
36. Postman pieprasījumam, kas pārsniedz 50 kilobaitus, API atgriež HTTP atbildi 413.
37. Sīkdatnei `ft_visitor` ir iestatīts `HttpOnly` atribūts.
### Lietotāja saskarne
38. Pārslēdzot skatus sānjoslā, katrs skats ietilpst pieejamajā ekrāna platumā.
39. Mobilajā režīmā izvēlne ir novietota apakšā un saturs tiek attēlots vienā kolonnā.
40. Pārslēdzot tumšo vai gaišo motīvu un pārlādējot lapu, izvēle saglabājas.
41. Mēneša izvēlē darbojas bultas, mēnešu režģis un gada maiņa, bet dati tiek atjaunoti atbilstoši izvēlei.
42. Plakāta logā pievienojot izdevumu vai iestatot budžetu, dati fonā tiek atjaunoti.
43. Ja serveris tiek apturēts un lietotājs mēģina pievienot darījumu, parādās kļūdas ziņojums un lapa nesabrūk.
### Rezerves kopija
44. Izpildot komandu `npm run backup`, tiek izveidots fails `backups/finance_DATUMS.db`.
45. Aizstājot `finance.db` ar rezerves kopiju, lietotnes dati atgriežas tādā stāvoklī, kāds bija kopijas izveides brīdī.
46. Pārlūka tīkla skatā ir redzamas vajadzīgās drošības galvenes, bet nav redzama `x-powered-by` galvene. Šis tests tika apstiprināts.
47. Izpildot komandu `node scripts/perf-db.js`, skripts veiksmīgi pabeidz darbus un indeksa izmantošana samazina vaicājuma laiku. Testa laikā mēneša kopsummas vaicājums aizņēma 3,317 milisekundes bez indeksa un 0,447 milisekundes ar indeksu.
48. Izpildot `docker compose up --build`, Docker attēls tiek veiksmīgi uzbūvēts un konteiners palaižas.
49. Izpildot `docker compose ps`, lietotnes konteinera statuss ir `healthy`.
50. Pēc darījuma pievienošanas, izpildot `docker compose down` un pēc tam `docker compose up -d`, darījums joprojām ir pieejams.
51. PDF lejupielādes testā konteinerā latviešu burti un euro zīme tiek attēlotas pareizi.
52. Izpildot `docker compose exec app npm run backup`, rezerves kopijas fails parādās projekta mapē `backups/`.
## Rezultātu kopsavilkums
Kopumā tika sastādīti 52 testi. Testu precīzu izturēto un neizturēto skaitu aizpilda pēc testēšanas pabeigšanas.
## Atrastās kļūdas
### K-01: Baltā lapa pēc palaišanas
Lietotnes adrese `localhost:3000` atvēra tukšu baltu lapu. Cēlonis bija tas, ka `index.html` saturs nebija saglabāts vai bija tukšs. Problēma tika novērsta, saglabājot pilnu faila saturu ar komandu Save All. Kļūda ir novērsta.
### K-02: Nav dizaina un kategorijas netiek ielādētas
Lapā nebija redzams paredzētais dizains un kategorijas netika ielādētas. Cēlonis bija nepilnīgi saglabāti vai aizstāti `style.css` un `app.js` faili. Abi faili tika aizstāti ar pilnām versijām. Kļūda ir novērsta.
### K-03: Git nav atpazīts PowerShell vidē
PowerShell neatpazina `git` komandu. Cēlonis bija tas, ka Git instalācijas mape nebija pievienota sistēmas PATH sarakstam. Tika pievienots `C:\Program Files\Git\cmd`, un VS Code vide tika pārstartēta. Kļūda ir novērsta.
### K-04: Pēc nepareizas komandas tika zaudēta PATH vērtība
Pēc nepareizas komandas lietotāja PATH saturēja tikai Git ceļu. Cēlonis bija lieka atpakaļvērstā slīpsvītra un iepriekšējās vērtības nolasīšanas problēma. PATH sarakstā tika atjaunoti trūkstošie ceļi. Kļūda ir novērsta.
### K-05: Pirmajā commitā iekļauts node_modules
Git pirmajā commitā tika pievienota `node_modules` mape, kuras izmērs bija aptuveni 11 megabaiti. Cēlonis bija nepareizi iestatīts `.gitignore`. Mape tika dzēsta no Git versiju kontroles ar `git rm -r --cached node_modules`, un `.gitignore` tika papildināts. Kļūda ir novērsta.
### K-06: Git push neizdevās, jo nebija norādīta augšupupstrāmes atzars
Pēc commit izveides `git push` neizdevās, jo lokālais zars nebija saistīts ar GitHub. Zars tika saistīts ar komandu `git push -u origin main`. Kļūda ir novērsta.
### K-07: Terminālis iestrēgst komandas meklēšanas režīmā
Terminālī tika aktivizēts `fwd-i-search` režīms, jo tika piespiests `Ctrl + S`. Režīmu var aizvērt ar `Esc` vai `Ctrl + C`. Kļūda ir novērsta, un turpmāka saglabāšana termināļa vietā jāveic ar `Ctrl + K`, pēc tam `S`.
### K-08: Plakāts neatvēra kategorijas logu
Pēc klikšķa plakātā netika atvērts kategorijas logs. Cēlonis bija vecs klikšķa apstrādātājs, kas ritināja lapu uz formas laukiem. Vecais apstrādātāja bloks tika izdzēsts ar palīdzību no `Select-String` meklēšanas. Kļūda ir novērsta.
### K-09: Papildu atrastā kļūda
Šīs sadaļas ierakstu aizpilda ar konkrētu kļūdu, ja testēšanas laikā tiek konstatēta problēma.
