# DevOps es uzemeltetesi attekintes

## Architektura es halozat
- Szolgaltatasok: mongo (mongo:7), redis (redis:7-alpine), backend (Node.js/Express/TypeScript), frontend (Angular + Nginx).
- Halozat: elkulonitett arena_net bridge halozat, perzisztens volume-ok (mongo_data, redis_data, backend_uploads).
- Kornyezetek: docker-compose.yml (alap/verziozott) es docker-compose.dev.yml (kulon diplomamunka_dev adatbazis, mongo_data_dev volume es 3001 / 8081 portok).
- Titokkezeles: .env.example sablon es kornyezeti valtozok (JWT_SECRET, MONGO_URI, REDIS_URL, CORS_ORIGIN), .env kizarva a .gitignore-ban.

## Technologiai dontesek es a Redis szerepe
- Node.js + Express + TypeScript (backend): egységes JavaScript/TypeScript ökoszisztéma a frontenddel, gyors REST API-fejlesztés és típusellenőrzés a build során.
- Angular + Nginx (frontend): komponensalapú SPA felépítés, amelyet az Nginx statikus kiszolgálással és SPA fallback (`try_files`) routinggal szolgál ki.
- MongoDB (`mongo:7`): dokumentumorientált adatmodell a rendezvények, helyszínek, felhasználók és jegyek rugalmas tárolására, külön `mongo_data` volume-mal.
- Redis (`redis:7-alpine`) és a tényleges szerepe: a konténerstack és a `REDIS_URL` (`redis://redis:6379`) környezeti változó ki van építve és fut a `redis_data` volume-mal, azonban az alkalmazás jelenlegi állapotában a Redis még csak infrastruktúra-szinten (és a tervezett párhuzamos jegyvásárlási / Redlock zárolási fejlesztés alapjaként) van jelen, nem pedig aktív üzleti vagy session-tárolási függőségként a fő kérésútvonalon.
- Docker Compose (`docker-compose.yml` és `docker-compose.dev.yml`): egyfős fejlesztéshez és oktatási reprodukálhatósághoz átlátható, deklaratív és hordozható többkonténeres környezetet ad; az alap stack (`3000` / `8080`, `diplomamunka`, `mongo_data`) és a fejlesztői stack (`3001` / `8081`, `diplomamunka_dev`, `mongo_data_dev`) külön portokkal, adatbázisnévvel és volume-mal különül el, miközben a `.env` és a `.env.example` szétválasztja a konfigurációt a kódtól.

## CI, biztonsag es SBOM
- GitHub Actions workflow (.github/workflows/ci.yml): backend es frontend build, npm test fustteszt, Docker image build, Trivy sebezhetosegvizsgalat es CycloneDX SBOM riportok (sbom-backend.cdx.json, sbom-frontend.cdx.json).
- Verziozas es rollback: APP_VERSION alapu image-cimkezes (1.0.0 <-> 1.0.1), a tesztbizonyitek a docs/rollback-evidence.log fajlban.

## CD / GitOps es kiadasi allapot
- Deklarativ kivant allapot: a deploy/release-state.yaml rogziti a kivant verzio-allapotot (1.0.0), a szolgaltatasok image-eit, a health/metrics vegpontokat es a rollback-strategiat.
- Automatizalt kiadasi csomag: a main agra erkezo sikeres CI-futas utan a workflow elkesziti a release-bundle-1.0.0 artifactot a deploy/release-state.yaml es a felpitett 1.0.0-s image-ekkel.

## Git-előzmények biztonsági ellenőrzése

A repository Git-előzményeinek titokellenőrzését a Gitleaks eszközzel, Docker-konténerben végeztem el.

- Átvizsgált commitok száma: 9.
- Átvizsgált adatmennyiség: 959,74 KB.
- Találatok száma: 1.
- Manuálisan azonosított téves riasztások száma: 1.
- Azonosított valódi hozzáférési titkok száma: 0.

A Gitleaks az `.env.example` fájlban található `JWT_SECRET` konfigurációs mintaértéket jelölte meg. A korábbi fájlverziót a `git show` paranccsal manuálisan ellenőriztem, amely igazolta, hogy a találat konfigurációs helyőrző.

Az ellenőrzés során valódi hozzáférési titkot nem azonosítottam.