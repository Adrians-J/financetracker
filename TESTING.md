# Testēšana

## Testēšanas vide
| Parametrs | Vērtība |
|---|---|
| Operētājsistēma | Windows [versija] |
| Node.js | [node --version] |
| Pārlūks | Chrome [versija] |
| Datums | [datums] |
| Rīki | pārlūka konsole (F12), Postman |

## Metodes
- **Manuālie testi** lietotnes saskarnē.
- **API testi** ar Postman (derīgi un nederīgi pieprasījumi). Kolekcija eksportēta failā `postman_collection.json`.
- **Drošības testi**: ievades ar ļaunprātīgu saturu, citu apmeklētāju ierakstu numuri.

## Testu saraksts
| Nr. | Tests (ievade) | Gaidāmais rezultāts | Rezultāts |
|---|---|---|---|
| **Darījumi** | | | |
| 1 | Pievienot ienākumu 1200 € (Alga) | Parādās sarakstā, bilance +1200 | |
| 2 | Pievienot izdevumu 23,50 € (Pārtika) | Parādās sarakstā, bilance −23,50 | |
| 3 | Tukšs nosaukums | Kļūdas ziņojums, nesaglabājas | |
| 4 | Summa 0 | Kļūdas ziņojums | |
| 5 | Negatīva summa (Postman) | 400 | |
| 6 | Nederīgs datums (Postman: `2026-13-45x`) | 400 | |
| 7 | Izdevuma veids ar ienākumu kategoriju (Postman) | 400 | |
| 8 | Pievienot 0,10 € un 0,20 € | Kopsumma tieši 0,30 € | |
| 9 | Labot darījuma summu | Izmaiņas redzamas sarakstā, plakātā, grafikā | |
| 10 | Dzēst darījumu | Pazūd, summas atjaunojas | |
| 11 | Meklēt pēc nosaukuma | Tikai atbilstošie ieraksti | |
| 12 | Filtrs pēc veida un kategorijas | Tikai atbilstošie ieraksti | |
| **Kategorijas** | | | |
| 13 | Jauna kategorija ar ikonu un krāsu | Plakāts parādās panelī ar izvēlēto izskatu | |
| 14 | Kategorija ar esošu nosaukumu | Kļūda, 409 | |
| 15 | Labot ikonu un krāsu | Plakāts un grafiks pārkrāsojas | |
| 16 | Dzēst kategoriju ar darījumiem | Kļūda, kategorija paliek | |
| 17 | Dzēst tukšu kategoriju | Pazūd | |
| 18 | Nederīga krāsa (Postman: `red`) | 400 | |
| **Budžeti** | | | |
| 19 | Iestatīt budžetu kategorijai | Josla un atlikums plakātā un sarakstā | |
| 20 | Izdevumi virs budžeta | Josla sarkana, "Pārsniegts par..." | |
| 21 | Kopējais budžets (visi izdevumi) | Redzams sarakstā | |
| 22 | Atkārtoti iestatīt to pašu budžetu | Tiek aizstāts, dublikāta nav | |
| 23 | Dzēst budžetu | Pazūd | |
| **Mērķi** | | | |
| 24 | Izveidot mērķi 800 € | Parādās ar 0% | |
| 25 | Pievienot 150 € | Josla 19% | |
| 26 | Izņemt vairāk nekā uzkrāts | Kļūda, summa nemainās | |
| 27 | Sasniegt mērķi | Rādās "Mērķis sasniegts" | |
| **Pārskati** | | | |
| 28 | Mēneša pārskata summas | Sakrīt ar darījumu sarakstu | |
| 29 | Janvāris (salīdzinājums ar iepriekšējo decembri) | Pareizs iepriekšējais gads | |
| 30 | PDF lejupielāde | Fails atveras, garumzīmes un summas pareizas | |
| 31 | Mēnesis bez darījumiem | Paziņojumi, nav kļūdu, PDF tukšs, bet derīgs | |
| **Privātums un drošība** | | | |
| 32 | Atvērt lietotni privātajā logā | Tukša darba vieta ar noklusējuma kategorijām | |
| 33 | DELETE /api/transactions/{cita apmeklētāja ID} | 404, ieraksts paliek | |
| 34 | Nosaukums `<img src=x onerror=alert(1)>` | Rādās kā teksts, brīdinājums neparādās | |
| 35 | Meklēšana `' OR 1=1 --` | Nav kļūdas, nav papildu datu | |
| 36 | Pieprasījums virs 50 KB (Postman) | 413 | |
| 37 | Sīkdatne `ft_visitor` | Atzīmēta kā HttpOnly | |
| **Saskarne** | | | |
| 38 | Pārslēgt skatus sānjoslā | Katrs skats ietilpst ekrānā | |
| 39 | Mobilais režīms (F12, Ctrl+Shift+M) | Izvēlne apakšā, viena kolonna | |
| 40 | Pārslēgt motīvu un pārlādēt lapu | Izvēle saglabājas | |
| 41 | Mēneša izvēle: bultiņas, režģis, gada maiņa | Dati atjaunojas | |
| 42 | Plakāta logs: pievienot izdevumu, iestatīt budžetu | Dati atjaunojas fonā | |
| 43 | Apturēt serveri un mēģināt pievienot | Kļūdas ziņojums, lapa nesabrūk | |
| **Rezerves kopija** | | | |
| 44 | `npm run backup` | Fails `backups/finance_DATUMS.db` | |
| 45 | Atjaunot kopiju (aizstāt `finance.db`) | Dati atgriežas tādi, kādi bija | |
| 46 | Drošības galvenes atbildē (F12 → Network) | Redzamas trīs galvenes | ✅ Pagaidu servera atbildē redzamas visas trīs; `x-powered-by` nav. |
| 47 | `node scripts/perf-db.js` | Skripts pabeidzas, indekss samazina laiku | ✅ Pabeidzās: mēneša kopsummas 3.317 ms bez indeksa un 0.447 ms ar indeksu. |
| 48 | `docker compose up --build` | Attēls tiek uzbūvēts, konteiners startē | |
| 49 | `docker compose ps` | Statuss `healthy` | |
| 50 | Pievienot darījumu, `docker compose down`, `docker compose up -d` | Darījums joprojām ir | |
| 51 | PDF lejupielāde konteinerā | Latviešu burti un € zīme pareizi | |
| 52 | `docker compose exec app npm run backup` | Fails parādās `backups/` | |

## Kopsavilkums
| Kopā testu | Izturēti | Neizturēti | Datums |
|---|---|---|---|
| 52 | | | |

## Atrastās kļūdas
| Nr. | Apraksts | Cēlonis | Risinājums | Statuss |
|---|---|---|---|---|
| K-01 | Lapa `localhost:3000` balta | `index.html` bija tukšs, izmaiņas nebija saglabātas | Failu saturs saglabāts (Save All) | Labots |
| K-02 | Lapai nav dizaina, kategorijas netiek ielādētas | `style.css` un `app.js` nebija saglabāti vai bija nepilni | Faili aizstāti ar pilnajām versijām | Labots |
| K-03 | `git` nav atpazīts PowerShell | Git mape nebija sistēmas PATH sarakstā | Pievienots `C:\Program Files\Git\cmd`, VS Code pārstartēts | Labots |
| K-04 | Pēc nepareizas komandas lietotāja PATH saturēja tikai Git ceļu | Komandā bija lieka `\` pirms `$old`, un iepriekšējā vērtība netika nolasīta | PATH sarakstā atjaunoti trūkstošie ceļi | Labots |
| K-05 | Pirmajā commitā iekļauts `node_modules` (~11 MB) | `.gitignore` nebija pareizi iestatīts | `git rm -r --cached node_modules`, atjaunots `.gitignore` | Labots |
| K-06 | `git push` neizdevās ("no upstream branch") | Zars nebija saistīts ar GitHub | `git push -u origin main` | Labots |
| K-07 | Terminālis "iesala" (`fwd-i-search`) | `Ctrl + S` nospiests terminālī, nevis redaktorā | `Esc` vai `Ctrl + C`; saglabāšana ar `Ctrl + K`, tad `S` | Labots |
| K-08 | Plakāts neatvēra kategorijas logu | Palika vecais klikšķa apstrādātājs, kas ritināja uz formu | Vecais bloks izdzēsts (atrasts ar `Select-String`) | Labots |
| K-09 | [pievieno] | | | |
