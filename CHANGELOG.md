# Izmaiņu vēsture

## [0.9.0] 2026-12-08
### Pievienots
- Docker: `Dockerfile` (divu posmu), `.dockerignore`, `docker-compose.yml`
- Datubāzes sējums `finance-data`, veselības pārbaude, lietotne darbojas bez root tiesībām

## [0.8.0] 2026-12-04
### Pievienots
- Veiktspējas mērījumu skripti `scripts/perf-db.js`, `scripts/perf-http.js`
- Drošības galvenes, `x-powered-by` izslēgts
- Drošības apskats un veiktspējas analīze (MAINTENANCE.md)

Formāts balstīts uz principu "Pievienots / Mainīts / Labots".

## [0.7.0] 2026-12-03
### Pievienots
- Privāta darba vieta katram apmeklētājam bez pieteikšanās (`visitor.js`, tabula `visitors`)
- Datu izolācija: `user_id` visās tabulās un visos vaicājumos
- Neaktīvo darba vietu automātiska dzēšana, ierobežojumi jaunu darba vietu veidošanai
### Mainīts
- Datubāzes migrācija: tabula `categories` pārbūvēta ar `UNIQUE (user_id, name, type)`
### Izmaiņu pieprasījumi
- Lietotāju konti apsvērti un atmesti (skat. MAINTENANCE.md, IP-04)

## [0.6.0] 2026-12-03
### Pievienots
- Sānjoslas navigācija un skati (Panelis, Darījumi, Kategorijas, Budžeti, Mērķi, Pārskati)
- Kategorijas logs ar ātro izdevuma pievienošanu un budžeta iestatīšanu
- Uzkrājumu mērķi
- Kategoriju ikonas un krāsas (kolonnas `icon`, `color`)
- Mēneša izvēles panelis ar bultiņām un mēnešu režģi
### Mainīts
- Izkārtojums ietilpst ekrānā bez lapas ritināšanas; telefonā navigācija pārvietota uz apakšu

## [0.5.0] 2026-12-02
### Pievienots
- Rezerves kopijas skripts `npm run backup`
- README, TESTING.md
### Mainīts
- Mēneša pārskata eksports nomainīts no CSV uz PDF (pdfkit)

## [0.4.0] 2026-12-02
### Pievienots
- Mēneša budžeti ar progresa joslu
- Kategoriju pārvaldība (pievienot, pārdēvēt, dzēst ar aizsardzību)
- Mēneša pārskats ar salīdzinājumu ar iepriekšējo mēnesi

## [0.3.0] 2026-11-28
### Pievienots
- Tumšais un gaišais motīvs, kategoriju plakāti
### Labots
- `node_modules` izņemts no repozitorija, atjaunots `.gitignore`

## [0.2.0] 2026-11-28
### Pievienots
- Darījumu rediģēšana, meklēšana un filtri

## [0.1.0] 2026-11-28
### Pievienots
- Express serveris, SQLite shēma, darījumu CRUD, kategoriju saraksts, mēneša kopsavilkums
- Pamata frontend ar grafiku
