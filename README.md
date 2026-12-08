# FinanceTracker

Tīmekļa lietotne personīgo finanšu uzskaitei: ienākumi un izdevumi, kategorijas ar savām
ikonām un krāsām, mēneša budžeti, uzkrājumu mērķi, grafiki un mēneša pārskats ar PDF
lejupielādi. Katrs apmeklētājs automātiski saņem savu privāto darba vietu bez reģistrācijas.

## Tehnoloģijas
| Daļa | Rīks |
|---|---|
| Serveris | Node.js, Express |
| Datubāze | SQLite (better-sqlite3) |
| Lietotāja saskarne | HTML, CSS, JavaScript (bez ietvara), Chart.js |
| PDF pārskats | pdfkit |
| Versiju kontrole | Git, GitHub |
| API testēšana | Postman |

## Uzstādīšana un palaišana
Nepieciešams Node.js (LTS versija).
```bash
npm install
npm start
```
Lietotne atveras adresē http://localhost:3000. Datubāzes fails `finance.db` tiek izveidots automātiski.

**PDF fonts.** Windows datorā tiek izmantots Arial. Citā sistēmā ievieto mapē `fonts/` divus failus
`regular.ttf` un `bold.ttf` (piemēram, DejaVu Sans), lai PDF pareizi rādītu latviešu burtus.

**Vides mainīgie (nav obligāti):**
| Mainīgais | Nozīme |
|---|---|
| `PORT` | servera ports (noklusējums 3000) |
| `DB_PATH` | datubāzes faila ceļš (noklusējums `finance.db`) |
| `NODE_ENV=production` | sīkdatne tiek sūtīta tikai pa HTTPS |
| `MAX_VISITORS` | maksimālais darba vietu skaits (noklusējums 5000) |

## Palaišana ar Docker
```bash
docker compose up --build
```
Lietotne atveras adresē http://localhost:3000. Datubāze tiek glabāta Docker sējumā `finance-data`
(kartēts uz `/data`), tāpēc dati saglabājas pēc konteinera pārstartēšanas. Rezerves kopiju izveido ar:
```bash
docker compose exec app npm run backup
```
Kopija parādās projekta mapē `backups/`. Konteinera statusu pārbaudi ar `docker compose ps` — tam
jābūt `healthy`. Priekšplāna režīmu apturi ar `Ctrl + C`; fonā palaid ar `docker compose up -d`
un apturi ar `docker compose down`. Dati saglabājas pēc `docker compose down` un tiek dzēsti tikai
ar `docker compose down -v`. Lai pārbaudītu datu saglabāšanu, pievieno lietotnē ierakstu, izpildi
`docker compose down` un `docker compose up -d`, pēc tam pārliecinies, ka ieraksts joprojām ir pieejams.

## Funkcijas
- Darījumu pievienošana, labošana, dzēšana; meklēšana un filtri (veids, kategorija, nosaukums)
- Kategorijas ar izvēlētu ikonu un krāsu; kategoriju nevar dzēst, ja tā tiek izmantota
- Mēneša budžeti (pa kategorijām vai kopējais) ar progresa joslu un pārsnieguma norādi
- Uzkrājumu mērķi ar naudas pievienošanu un izņemšanu
- Panelis ar bilanci, kategoriju plakātiem un izdevumu grafiku; plakāts atver kategorijas logu
- Mēneša pārskats ar salīdzinājumu ar iepriekšējo mēnesi un PDF lejupielādi
- Tumšais un gaišais motīvs, pielāgojas datoram un telefonam
- Privāta darba vieta katram apmeklētājam (bez pieteikšanās)
- Datubāzes rezerves kopija ar vienu komandu

## Arhitektūra
```mermaid
flowchart LR
    B[Pārlūks<br/>HTML, CSS, JS] -->|fetch /api| E[Express serveris<br/>server.js]
    E --> V[visitor.js<br/>sīkdatne nosaka darba vietu]
    V --> R[routes<br/>transactions, categories,<br/>budgets, goals, reports]
    R --> D[(SQLite<br/>finance.db)]
    R -->|JSON vai PDF| B
```
Pārlūks sazinās ar serveri caur REST API (JSON). Serveris pārbauda datus, izpilda SQL
vaicājumus un atgriež rezultātu. Visi vaicājumi ir ierobežoti ar apmeklētāja darba vietu.

## Datubāze
```mermaid
erDiagram
    VISITORS ||--o{ CATEGORIES : "ir"
    VISITORS ||--o{ TRANSACTIONS : "ir"
    VISITORS ||--o{ BUDGETS : "ir"
    VISITORS ||--o{ GOALS : "ir"
    CATEGORIES ||--o{ TRANSACTIONS : "klasificē"
    CATEGORIES |o--o{ BUDGETS : "ierobežo"

    VISITORS {
        int id PK
        text token_hash UK
        int created_at
        int last_seen
    }
    CATEGORIES {
        int id PK
        int user_id FK
        text name
        text type
        text icon
        text color
    }
    TRANSACTIONS {
        int id PK
        int user_id FK
        int category_id FK
        text title
        int amount_cents
        text type
        text transaction_date
        text description
    }
    BUDGETS {
        int id PK
        int user_id FK
        int category_id FK
        int month
        int year
        int amount_cents
    }
    GOALS {
        int id PK
        int user_id FK
        text name
        int target_cents
        int saved_cents
    }
```
Budžetam `category_id` var būt tukšs (`NULL`): tad tas ir kopējais mēneša budžets visiem izdevumiem.

**Dizaina lēmumi**
- **Summas glabājas centos kā veseli skaitļi**, jo decimāldaļskaitļi rada noapaļošanas kļūdas
  (piemēram, 0,1 + 0,2 nav tieši 0,3).
- **Datumi** glabājas kā teksts `GGGG-MM-DD`, tāpēc tos var pareizi kārtot un filtrēt pēc mēneša.
- **Kategorijas dati netiek dublēti darījumos**: darījumā ir tikai `category_id`, un nosaukumu,
  ikonu un krāsu iegūst ar `JOIN`. Tā datus var mainīt vienā vietā.
- **Ierobežojumi:** `PRIMARY KEY`, `FOREIGN KEY` (ieslēgti ar `PRAGMA foreign_keys = ON`),
  `CHECK` (veids ir `income` vai `expense`, summa > 0, mēnesis 1–12), `UNIQUE` (kategorijas
  nosaukums vienam apmeklētājam; viens budžets vienai kategorijai mēnesī).
- **Indeksi:** `transactions (user_id, transaction_date)` un `categories (user_id)` paātrina
  mēneša vaicājumus.
- **Vaicājumu veidi:** `JOIN`, `GROUP BY` ar `SUM`, `CASE WHEN` kopsummām, apakšvaicājums
  budžeta izlietojumam, transakcijas (`db.transaction`) vairākiem saistītiem ierakstiem.

## API
| Metode | Adrese | Darbība |
|---|---|---|
| GET | /api/session | izveido darba vietu, ja vēl nav |
| GET | /api/transactions | saraksts (filtri: month, category_id, type, q) |
| POST | /api/transactions | pievienot darījumu |
| PUT | /api/transactions/:id | labot darījumu |
| DELETE | /api/transactions/:id | dzēst darījumu |
| GET | /api/categories | kategoriju saraksts |
| POST | /api/categories | pievienot kategoriju (name, type, icon, color) |
| PUT | /api/categories/:id | labot nosaukumu, ikonu, krāsu |
| DELETE | /api/categories/:id | dzēst (ja netiek izmantota) |
| GET | /api/budgets?month=&year= | budžeti ar faktiskajiem izdevumiem |
| POST | /api/budgets | izveidot vai atjaunot budžetu |
| DELETE | /api/budgets/:id | dzēst budžetu |
| GET | /api/goals | mērķu saraksts |
| POST | /api/goals | izveidot mērķi |
| POST | /api/goals/:id/deposit | pievienot (vai ar mīnusu izņemt) naudu |
| DELETE | /api/goals/:id | dzēst mērķi |
| GET | /api/reports/monthly?month=YYYY-MM | mēneša kopsavilkums |
| GET | /api/reports/pdf?month=YYYY-MM | PDF pārskata lejupielāde |

Kļūdu kodi: `400` nederīgi dati, `404` ieraksts nav atrasts, `409` konflikts (dublikāts vai
kategorija tiek izmantota), `429` pārāk daudz pieprasījumu.

## Drošība
- **SQL injekcijas novēršana:** visi vaicājumi ir parametrizēti (`?`), lietotāja teksts netiek
  ievietots SQL tekstā.
- **XSS novēršana:** frontend visu lietotāja ievadīto tekstu ekranē pirms attēlošanas.
- **Validācija abās pusēs:** pārlūkā (`required`, `min`) un serverī (veids, summa, datums, krāsa).
- **Darba vietas:** apmeklētāju atpazīst pēc nejaušas sīkdatnes (`HttpOnly`, `SameSite=Lax`,
  `Secure` produkcijā). Datubāzē glabājas tikai tās SHA-256 jaucējkods.
- **Datu izolācija:** katram vaicājumam ir `user_id`, tāpēc cita apmeklētāja ieraksta numurs
  atgriež `404`.
- **Ierobežojumi:** ne vairāk kā 20 jaunas darba vietas stundā no vienas IP adreses, kopējais
  darba vietu limits, JSON pieprasījums līdz 50 KB. Neaktīvās darba vietas tiek dzēstas pēc 90 dienām.

## Rezerves kopijas
```bash
npm run backup
```
Kopija tiek saglabāta mapē `backups/` ar šodienas datumu (izmanto SQLite `backup` metodi, tāpēc
ir droša arī tad, kad serveris darbojas).

**Atjaunošana:** aptur serveri (`Ctrl + C`), aizstāj `finance.db` ar kopiju no `backups/`
un palaid serveri vēlreiz.

## Projekta struktūra
```
server.js          servera ieejas punkts
visitor.js         apmeklētāja darba vietas noteikšana
db.js              datubāzes shēma, migrācijas, noklusējuma dati
backup.js          rezerves kopijas skripts
routes/            API maršruti (transactions, categories, budgets, goals, reports)
public/            frontend (index.html, style.css, app.js)
```

## Dokumentācija
- [TESTING.md](TESTING.md): testu saraksts, rezultāti un atrastās kļūdas
- [CHANGELOG.md](CHANGELOG.md): izmaiņu vēsture
- [MAINTENANCE.md](MAINTENANCE.md): uzturēšanas process, izmaiņu pieprasījumi, ietekmes analīze

## Zināmie ierobežojumi
- Dati ir piesaistīti pārlūka sīkdatnei: citā ierīcē vai pēc sīkdatņu dzēšanas darba vieta ir tukša.
- Bezmaksas hostinga pakalpojumos datubāzes fails var tikt dzēsts pēc servera pārstartēšanas.
- Valūta ir fiksēta (EUR).
- Automātiskie testi vēl nav ieviesti, testēšana notiek manuāli un ar Postman.
- [pievieno savas atrastās problēmas]

## Izmantotie rīki
Projekts izstrādāts prakses laikā. Izstrādes procesā AI rīks tika izmantots ierobežotā apjomā
kā palīgs informācijas meklēšanai un nelielu kodu fragmentu izveidei. Lietotnes arhitektūru,
koda izmaiņas, testēšanu un galīgos lēmumus veica izstrādātājs.

## Autors
Adriāns Jērcītis 27grupa
