# FinanceTracker

Tīmekļa lietotne personīgo finanšu uzskaitei: ienākumu un izdevumu reģistrēšana,
kategorijas, mēneša budžeti, grafiki un mēneša pārskati ar PDF lejupielādi.

## Tehnoloģijas
HTML, CSS, JavaScript, Node.js, Express, SQLite (better-sqlite3), Chart.js, pdfkit, Git/GitHub, Postman.

## Uzstādīšana un palaišana
```bash
npm install
npm start
```
Lietotne atveras adresē http://localhost:3000. Datubāze `finance.db` tiek izveidota automātiski.

## Funkcijas
- Darījumu pievienošana, labošana, dzēšana
- Meklēšana un filtri (veids, kategorija, nosaukums)
- Kategoriju pārvaldība (nevar dzēst kategoriju, kas tiek izmantota)
- Kategoriju ikonas un krāsas
- Mēneša budžeti ar progresa joslu un pārsnieguma norādi
- Uzkrājumu mērķu izveide, papildināšana un pārvaldība
- Mēneša izvēles panelis
- Sākuma panelis ar bilanci, grafiku un kategoriju plakātiem
- Mēneša pārskats ar salīdzinājumu ar iepriekšējo mēnesi un PDF lejupielāde
- Tumšais un gaišais motīvs

## Datubāzes struktūra
| Tabula | Lauki |
|---|---|
| categories | id, name, type (income/expense), icon, color |
| transactions | id, category_id, title, amount_cents, type, transaction_date, description |
| budgets | id, category_id (NULL = kopējais), month, year, amount_cents |
| goals | id, name, target_cents, saved_cents |

Summas tiek glabātas **centos kā veseli skaitļi**, lai izvairītos no noapaļošanas kļūdām.
Tabulu savstarpējās saites: `transactions.category_id` un `budgets.category_id` atsaucas uz `categories.id`.

## API maršruti
| Metode | Adrese | Darbība |
|---|---|---|
| GET | /api/transactions | Darījumu saraksts (filtri: month, category_id, type, q) |
| POST | /api/transactions | Pievienot darījumu |
| PUT | /api/transactions/:id | Labot darījumu |
| DELETE | /api/transactions/:id | Dzēst darījumu |
| GET | /api/categories | Kategoriju saraksts |
| POST | /api/categories | Pievienot kategoriju |
| PUT | /api/categories/:id | Labot kategoriju (nosaukums, ikona, krāsa) |
| DELETE | /api/categories/:id | Dzēst kategoriju (ja netiek izmantota) |
| GET | /api/budgets?month=&year= | Budžeti ar faktiskajiem izdevumiem |
| POST | /api/budgets | Izveidot vai atjaunot budžetu |
| DELETE | /api/budgets/:id | Dzēst budžetu |
| GET | /api/goals | Uzkrājumu mērķu saraksts |
| POST | /api/goals | Izveidot uzkrājumu mērķi |
| POST | /api/goals/:id/deposit | Pievienot vai izņemt naudu no mērķa |
| DELETE | /api/goals/:id | Dzēst uzkrājumu mērķi |
| GET | /api/reports/monthly?month=YYYY-MM | Mēneša kopsavilkums |
| GET | /api/reports/pdf?month=YYYY-MM | PDF pārskata lejupielāde |

## Rezerves kopija
```bash
npm run backup
```
Kopija tiek saglabāta mapē `backups/` ar šodienas datumu. Atjaunošanai aptur serveri
un aizstāj `finance.db` ar kopiju.

## Testēšana
Testēšanas rezultāti ir failā [TESTING.md](TESTING.md).

## Zināmās problēmas un ierobežojumi
- Nav lietotāju kontu un autorizācijas: dati ir kopīgi visiem, kas atver lietotni.
- Produkcijā bezmaksas Render hostinga datubāzes dati netiek pastāvīgi saglabāti un var pazust pēc restarta vai atkārtotas izvietošanas.
- Kategorijām bez iestatītas ikonas tiek rādīta noklusējuma ikona.
- Valūta ir fiksēta (EUR).
- Darījuma veida un kategorijas veida atbilstība serverī netiek pārbaudīta.
- Datuma validācija pārbauda formātu, bet ne kalendāra datuma derīgumu.

## Izmantotie rīki
Projekts izstrādāts prakses laikā. Koda veidošanā izmantots AI palīgs (Claude)
kā mācību un izstrādes atbalsts; arhitektūra, testēšana un galīgie lēmumi pieņemti
paša izstrādātāja ziņā.

## Autors
Adriāns, 27. grupa, 17.11.2026
