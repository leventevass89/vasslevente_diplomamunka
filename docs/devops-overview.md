# DevOps es uzemeltetesi attekintes

## Architektura es halozat
- Szolgaltatasok: mongo (mongo:7), redis (redis:7-alpine), backend (Node.js/Express/TypeScript), frontend (Angular + Nginx).
- Halozat: elkulonitett arena_net bridge halozat, perzisztens volume-ok (mongo_data, redis_data, backend_uploads).
- Kornyezetek: docker-compose.yml (alap/verziozott) es docker-compose.dev.yml (kulon diplomamunka_dev adatbazis, mongo_data_dev volume es 3001 / 8081 portok).
- Titokkezeles: .env.example sablon es kornyezeti valtozok (JWT_SECRET, MONGO_URI, REDIS_URL, CORS_ORIGIN), .env kizarva a .gitignore-ban.

## CI, biztonsag es SBOM
- GitHub Actions workflow (.github/workflows/ci.yml): backend es frontend build, npm test fustteszt, Docker image build, Trivy sebezhetosegvizsgalat es CycloneDX SBOM riportok (sbom-backend.cdx.json, sbom-frontend.cdx.json).
- Verziozas es rollback: APP_VERSION alapu image-cimkezes (1.0.0 <-> 1.0.1), a tesztbizonyitek a docs/rollback-evidence.log fajlban.

## CD / GitOps es kiadasi allapot
- Deklarativ kivant allapot: a deploy/release-state.yaml rogziti a kivant verzio-allapotot (1.0.0), a szolgaltatasok image-eit, a health/metrics vegpontokat es a rollback-strategiat.
- Automatizalt kiadasi csomag: a main agra erkezo sikeres CI-futas utan a workflow elkesziti a release-bundle-1.0.0 artifactot a deploy/release-state.yaml es a felpitett 1.0.0-s image-ekkel[cite: 12].