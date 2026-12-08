# Lietotnes uzturēšana

## Uzturēšanas mērķis

Šajā dokumentā aprakstīts, kā tikt galā ar atrastām kļūdām, plānotām izmaiņām, rezerves kopijām,
drošības pārbaudēm un veiktspējas uzlabošanu. Uzturēšanas procesam jābūt regulāram, lai
lietotnes kods, datubāze un dokumentācija saglabātos vienotā stāvoklī.

## Uzturēšanas process

### Kļūdas labošanas process

1. Atrasto problēmu apraksta GitHub Issue, norādot atkārtošanas soļus un sagaidāmo rezultātu.
2. Pārbauda, vai problēma skar lietotāja saskarni, REST API, datubāzi vai konfigurāciju.
3. Pirms datubāzes izmaiņām izveido rezerves kopiju.
4. Kļūdu labo atsevišķā commitā vai zarā ar skaidru ziņojumu.
5. Pēc labošanas izpilda atbilstošos testus no faila TESTING.md.
6. Izmaiņas ieraksta CHANGELOG.md.
7. Ja kļūda bija atrasta testēšanas laikā, testu informācijā papildina aprakstu par cēloni, risinājumu un statusu.

### Izmaiņu pieprasījumu process

1. Pieņemtais pieprasījums tiek aprakstīts ar konkrētu mērķi.
2. Nosaka prioritāti un nepieciešamību.
3. Izanalizē ietekmi uz failiem, datiem, drošību, veiktspēju un dokumentāciju.
4. Ja izmaiņa ir nozīmīga, tā tiek sadalīta mazākos izpildāmos darbos.
5. Pēc izmaiņu ieviešanas tiek pārbaudīta esošā funkcionalitāte, lai jauna iespēja neizraisītu regresiju.

## Atrasto kļūdu žurnāls

Testēšanas laikā tika atklātas vairākas kļūdas. Tās dokumentētas failā TESTING.md sadaļā
"Atrastās kļūdas". Problēmas K-01 līdz K-08 ir novērstas un pārbaudītas.

## Izmaiņu pieprasījumu žurnāls

### IP-01: Uzkrājumu mērķi

Pieprasījums ir īstenots. Katram apmeklētājam ir pieejami savi uzkrājumu mērķi. Tie tiek glabāti
atsevišķā tabulā un tieši neietekmē darījumu bilanci.

### IP-02: Kategoriju ikonas un krāsas

Pieprasījums ir īstenots. Kategoriju tabulai pievienotas ikonas un krāsas kolonnas. Datu migrācijas
procesā esošajām kategorijām tiek piešķirti noklusējuma iestatījumi.

### IP-03: PDF pārskati

Pieprasījums ir īstenots. CSV pārskata vietā lietotnei pievienots PDF pārskats ar izvēlētā mēneša
darījumiem un kopsummām.

### IP-04: Lietotāju konti

Pieprasījums nav īstenots. Pieteikšanās sistēma prasītu paroles, drošības politikas un kontu
administrēšanu. Lietotnes paredzētajam mērķim tas nebija nepieciešams.

### IP-05: Privāta darba vieta katram apmeklētājam

Pieprasījums ir īstenots. Apmeklētāji tiek atdalīti pēc nejauši izveidotās HttpOnly sīkdatnes.
Datubāzes ierakstos glabājas darba vietas identifikatora jaucējkods, nevis pati sīkdatnes vērtība.

### IP-06: Gada grafiks

Šis pieprasījums ir plānots. Pirmajā izstrādes posmā jāizlemj, kādā formātā grafiks būs pārskatāmāks.

### IP-07: Atkārtoti maksājumi

Šis pieprasījums ir plānots. Pirms ieviešanas jāpārbauda, kādiem periodiem un lietotāja
iestatījumiem periodiski darījumi būtu jāģenerē.

### IP-08: Datuma diapazons vaicājumos

Šis pieprasījums ir atlikts. Pašreizējā datu apjomā absolūtais veiktspējas ieguvums ir mazs.
Izmaiņas īstenošana jāatsāk, ja datu apjoms būtiski palielinās.

### IP-09: Drošības galvenes

Pieprasījums ir īstenots. Serveris iestata nosaukuma aizsardzības, rāmis aizsardzības un pārsūtīšanas
politikas galvenes. Galvene x-powered-by ir atspējota.

### IP-10: Docker konteinerizācija

Pieprasījums ir īstenots. Docker konfigurācija ļauj vienādi palaist lietotni datorā, serverī un
izstrādes vidē. Datubāzei tiek izmantots atsevišķs Docker sējums.

## Izmaiņu ietekmes analīze

### Privātās darba vietas ieviešana

Šī izmaiņa tika nepieciešama, lai publiski pieejamā lietotnē viens apmeklētājs nevarētu skatīt vai
dzēst cita apmeklētāja datus.

Skartie faili bija db.js, visitor.js, server.js, visi routes mapes maršruti un public/app.js.
Datubāzes shēmā tika pievienots lietotāja identifikators tabulām un izveidoti atbilstoši
indeksi.

Galvenie riski bija datu zudums migrācijas laikā, darba vietas zudums pēc sīkdatnes dzēšanas un
masveida darba vietu izveide. Riskus mazināja pirms migrācijas izveidotā rezerves kopija,
jauno darba vietu ierobežojums un neaktīvo darba vietu dzēšana pēc 90 dienām.

Katrs pieprasījums tagad tiek saistīts ar atbilstošu darba vietas identifikatoru. Cita apmeklētāja
ieraksta pieprasījums atgriež 404 atbildi.

Izmaiņas atcelšanai izmanto datubāzes rezerves kopiju un iepriekšējā commita Git revert darbību.
Pārbaudes aprakstītas TESTING.md testos 32 līdz 37.

### Docker konteinerizācijas ieviešana

Jaunie faili ir Dockerfile, .dockerignore un docker-compose.yml. Lietotnes pamata kods palika
nemainīgs, bet dokumentācija tika papildināta ar Docker palaišanas un pārbaudes instrukcijām.

Galvenie riski bija datu zudums, ja konteineru dzēšana skar datu sējumu, PDF fontu atveide Linux
vidē un Secure sīkdatnes iestatījums lokālajā palaišanā.

Riski tika mazināti, glabājot datubāzi atsevišķā Docker sējumā, iekļaujot DejaVu fontus attēlā
un izmantot Secure iestatījumu tikai HTTPS produkcijas vidē.

Ja Docker palaišanu vajag atcelt, trīs jaunie Docker faili tiek dzēsti un lietotni var palaižt
ar komandu npm start. Testi 48 līdz 52 TESTING.md pārbauda būvēšanu, veselības stāvokli,
datu saglabāšanu, PDF un rezerves kopijas.

### Veidne nākamām izmaiņām

Ja projekta izmaiņa ir nozīmīga, tai jāatrod atbildes uz šādiem jautājumiem:

- Kāpēc izmaiņa ir nepieciešama?
- Kuri faili un datu tabulas tiek mainīti?
- Kā izmaiņa ietekmē lietotāju, datu drošību un veiktspēju?
- Kādus jaunus riskus tā rada?
- Kā riskus var mazināt?
- Kā izmaiņas var atcelt?
- Kādi testi jāizpilda pēc izmaiņas?

## Veiktspējas rādītāji

### Datubāzes testēšana

Datubāzes veiktspējas testi izpildīti 2026. gada 4. decembrī ar komandu
`node scripts/perf-db.js`. Tests tika veidots ar 100 000 darījumiem 50 darba vietām.

Mēneša kopsummas vaicājums bez indeksa aizņēma 3,317 milisekundes, ar indeksu
0,447 milisekundes un ar indeksu kopā ar datuma diapazonu 0,243 milisekundes.

Izdevumu kopsummas pēc kategorijām bez indeksa aizņēma 6,123 milisekundes, ar indeksu
0,549 milisekundes un ar indeksu kopā ar datuma diapazonu 0,281 milisekundes.

Darījumu saraksta vaicājums bez indeksa aizņēma 3,686 milisekundes, ar indeksu
0,459 milisekundes un ar indeksu kopā ar datuma diapazonu 0,222 milisekundes.

Izpildes plānā pirms indeksa tika izmantots pilns darījumu tabulas skenējums. Pēc indeksa izveides
SQLite meklēja tikai ierakstus konkrētai darba vietai. Indekss tiek izmantots kolonnām
user_id un transaction_date.

### HTTP atbilžu testēšana

HTTP atbilžu laiki tika mērīti ar komandu `node scripts/perf-http.js`. Katrs pieprasījums tika
atkārtots 50 reizes. Testā tika izmantoti 500 mēneša darījumi.

Darījumu saraksta pieprasījums vidēji aizņēma 14,1 milisekundi. Mēneša pārskata pieprasījums
vidēji aizņēma 14,5 milisekundes. Budžetu pieprasījums vidēji aizņēma 13,3 milisekundes.
Kategoriju pieprasījums vidēji aizņēma 14,3 milisekundes. PDF pārskata izveide vidēji aizņēma
89,8 milisekundes.

### Veiktspējas secinājumi

Indekss idx_tx_user_date samazināja mēneša kopsummas vaicājuma laiku no 3,317 uz
0,447 milisekundēm. Tas ir aptuveni 7,4 reizes ātrāks vaicājums.

Pašreizējā vaicājuma forma ar substr(transaction_date, 1, 7) indeksu pilnībā neizmanto datuma
filtru. Tāpēc ieteicama datuma robežvērtību izmantošana ar lielāku datu apjomu.

Lēnākais ir PDF pārskata pieprasījums. 89,8 milisekundes ir pieņemams laiks interaktīvai
lietotnei.

## Labās uzturēšanas prakses

- Katru izmaiņu veic mazā, pārskatāmā un pārbaudāmā apjomā.
- Rezerves kopija tiek izveidota pirms datubāzes izmaiņām.
- Katram commitam tiek izmantots saprotams apraksts.
- Paroles un citi slepeni dati netiek glabāti repozitorijā.
- `.gitignore` izslēdz node_modules, datubāzes failus un rezerves kopiju mapi.
- Atkarības pārbauda ar `npm audit` un `npm outdated`.
- Katras izmaiņas rezultāts tiek aprakstīts CHANGELOG.md.
- Pēc būtiskām izmaiņām jāpārbauda TESTING.md testa saraksts.

## Rezerves kopiju izveide un atjaunošana

Rezerves kopiju izveido ar komandu `npm run backup`. Kopija tiek saglabāta mapē backups/
SQLite backup metodes veidā, tāpēc tā ir droša arī lietotnes darbības laikā.

Atjaunošanai serveris vispirms jāaptur. Pēc tam paredzētais datubāzes fails finance.db tiek
aizstāts ar izvēlēto kopiju no mapes backups/. Pēc aizstāšanas serveris jāpalaiž atkārtoti.

Atjaunošanas precizitāti pārbauda, atverot lietotni un salīdzinot ierakstus ar testu
TESTING.md 45. testa rezultātu.

Ja lietotne darbojas Docker vidē, rezerves kopija tiek izveidota ar komandu
`docker compose exec app npm run backup`.

## Drošības apskats

Drošības pārbaude veikta 2026. gada 4. decembrī.

Atkarības tika pārbaudītas ar npm audit un npm outdated. Kritisku, augstu, vidēju vai zemu
ievainojamību netika atrasts, un novecojušas atkarības netika konstatētas.

Visi SQL vaicājumi izmanto parametrizētus argumentus. Lietotāja teksts netiek tieši ievietots SQL
teksta datu vaicājumā.

Lietotāja ievadītais teksts tiek ekranēts frontendā pirms attēlošanas. Krāsas serverī tiek
validētas ar paredzēto formātu.

Sīkdatne ft_visitor izmanto HttpOnly, SameSite=Lax un Secure iestatījumus produkcijas vidē.
Datubāzē tiek glabāts tikai sīkdatnes identifikatora jaucējkods.

Katrs darba vietas vaicājums izmanto user_id parametru. Ja tiek pieprasīts cita apmeklētāja
ieraksts, API atgriež 404 atbildi.

JSON pieprasījumu lielums ir ierobežots līdz 50 kilobaitiem. Dati tiek validēti serverī un
datubāzes tabulās ir definēti papildu CHECK ierobežojumi.

Serveris pieļauj ne vairāk kā 20 jaunas darba vietas stundā no vienas IP adreses. Ir iestatīts
kopējais darba vietu skaita ierobežojums.

HTTP atbildes satur nosniff, DENY un Referrer-Policy: strict-origin-when-cross-origin galvenes.
Galvene x-powered-by netiek nosūtīta.

Git repozitorijā netiek glabāti `.db`, `.env` faili, node_modules mape vai rezerves kopijas.

Ja lietotnē rodas kļūda, API atgriež vispārīgu ziņojumu, nevis iekšējo steka izdruku.

Chart.js bibliotēka un fonti tiek ielādēti no ārējiem serveriem. Šobrīd nav ieviesta integritātes
pārbaude un lokāla failu kopija. Ieteicamais uzlabojums ir pievienot lokālus failus vai SRI
integritātes pārbaudi.
