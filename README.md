# Rendezvénykezelő rendszer (Docker Compose)

Összetett rendezvénykezelő webalkalmazás konténerizált futtatási környezete (`mongo`, `redis`, `backend`, `frontend` szolgáltatásokkal az `arena_net` Docker hálózaton).

## Előfeltételek

* **Docker** és **Docker Compose** telepítve a gépen.
* Szabad portok a gazdagépen:
  * `8080` – Frontend (Angular + Nginx)
  * `3000` – Backend API (Node.js / Express + TypeScript)
  * `27017` – MongoDB adatbázis (`diplomamunka`)
  * `6379` – Redis

## Környezeti változók (`.env`) beállítása

Az első indítás előtt lépj be a projekt gyökérmappájába, ahol a `docker-compose.yml` található, majd hozd létre a helyi `.env` fájlt a `.env.example` sablonból:

```bash
cp .env.example .env
```

Windows PowerShell esetén:

```powershell
Copy-Item .env.example .env
```

Tekintsd át a környezeti változókat, és állíts be saját, erős `JWT_SECRET` értéket. A `.env` helyi konfigurációt tartalmaz, ezért nem kerülhet a Git repositoryba.

## Indítás és leállítás

1. Lépj be a projekt gyökérmappájába (`rendszer`), ahol a `docker-compose.yml` található.
2. Indítsd el a konténereket a háttérben (szükség esetén az image-ek felépítésével):

```bash
docker compose up -d --build
```

*(Ha az image-ek már korábban elkészültek, elegendő a `docker compose up -d` parancs is.)*

3. A futó konténerek állapotának és a backend naplójának ellenőrzése:

```bash
docker compose ps
docker compose logs -f backend
```

4. A rendszer leállítása:

```bash
docker compose down
```

> **Megjegyzés:** A `docker compose down` parancs megőrzi a perzisztens adatokat a `mongo_data`, `redis_data` és `backend_uploads` Docker volume-okban.

## Elérhetőségek

* **Webes felület (Frontend):** `http://localhost:8080`
* **Backend API:** `http://localhost:3000`
* **Adatbázis (`diplomamunka`):** `mongodb://localhost:27017/diplomamunka`


## Mintaadatok inicializálása (Database seeding)

Tiszta környezetből történő első indításkor az alkalmazás üres MongoDB-adatbázissal indul. A reprodukálhatóság érdekében a projekt tartalmaz egy seed scriptet (`backend/src/seed.ts`), amely létrehozza a rendszer kipróbálásához szükséges mintaadatokat.

**Fontos:** A seed script nem fut le automatikusan a Docker Compose indításakor, ezért a mintaadatok létrehozásához manuálisan kell futtatni az alábbi parancsokat.

A Docker Compose indítása után Git Bash terminálban futtatandó:

```bash
read -s -p "Tesztjelszo: " SEED_PASSWORD
echo
docker compose exec -e SEED_PASSWORD="$SEED_PASSWORD" backend npm run seed
unset SEED_PASSWORD
```

A futtatás során meg kell adni egy saját tesztjelszót.

A szkript az alábbi mintaadatokat hozza létre:

- 3 tesztfelhasználó különböző szerepkörökkel.
- 1 mintahelyszín 100 ülőhellyel.
- 3 aktív rendezvény.
- Rendezvényenként 100 elérhető jegy.

A szkript ismételt, egymást követő futtatása nem duplikálja a mintaadatokat, és nem törli a meglévő rekordokat. A jelszavak bcrypt segítségével hashelve kerülnek az adatbázisba.

A seed script kizárólag helyi demonstrációs és tesztkörnyezethez használható.

## Tesztfiókok

A seed script sikeres futtatása után az alábbi demonstrációs fiókok használhatók. A három újonnan létrehozott fiók jelszava a seed futtatásakor megadott tesztjelszó. A már létező fiókok jelszavát a szkript nem módosítja. A tesztjelszót éles környezetben nem szabad használni.

| Szerepkör | E-mail-cím | Jelszó |
| :--- | :--- | :--- |
| Felhasználó | `teszt.elek@gmail.com` | `Seed futtatásakor megadott jelszó` |
| Rendezvényszervező | `rendezveny.robert@gmail.com` | `Seed futtatásakor megadott jelszó` |
| Admin | `admin@test.com` | `Seed futtatásakor megadott jelszó` |

## Folyamatok, megfigyelhetőség és DevOps-dokumentáció

* **Főbb felhasználói folyamatok:**
  1. Felhasználói regisztráció / bejelentkezés és szerepkör-alapú elérés (`Felhasználó`, `Rendezvényszervező`, `Admin`) a webes felületen (`http://localhost:8080`).
  2. Rendezvények böngészése és kezelése a frontend és a backend API (`http://localhost:3000`) segítségével.
  3. **Felhasználói hibaútvonal:** bejelentkezés nélküli jegyvásárlási kérés (`POST /api/jegyek/vasarlas`) esetén az API 401 vagy 403 státuszkóddal elutasítja a kérést. A felhasználó bejelentkezés után próbálkozhat újra. Az elutasítást a füstteszt ellenőrzi.
* **Üzemeltetési helyreállítás:** hibás vagy nem kívánt kiadás (`1.0.1`) esetén visszaállítás (`rollback`) az ellenőrzött `1.0.0` verzióra (`APP_VERSION=1.0.0 docker compose up -d --no-deps backend frontend`) és az `/api/health` végpont ellenőrzése.
* **Megfigyelhetőség és tesztelés:**
  * Egészségellenőrzés: `GET http://localhost:3000/api/health`
  * Metrikák: `GET http://localhost:3000/metrics`
  * Backend füstteszt: `cd backend && npm run build && npm test`
* **Kapcsolódó dokumentáció és bizonyítékok:**
  * [DevOps és üzemeltetési áttekintés](docs/devops-overview.md)
  * [Megfigyelhetőség, SLI/SLO és üzemeltetési futáskönyv](docs/slo-and-runbook.md)
  * [Rollback tesztbizonyíték](docs/rollback-evidence.log)
  * [AI-támogatott munkafolyamat szakmai ellenőrzése](docs/ai-workflow.md)
  * CI workflow (build, füstteszt, Trivy, CycloneDX SBOM): `.github/workflows/ci.yml`

## Automatizált kiadási folyamat (CD/GitOps)

A `.github/workflows/ci.yml` GitHub Actions workflow a `main` ágra történő push és pull request esetén buildet, backend füsttesztet, Docker image buildet, Trivy biztonsági vizsgálatot és CycloneDX SBOM-generálást végez.

Sikeres `main` push futás esetén a workflow automatikusan összeállítja a `release-bundle-1.0.0` kiadási csomagot, amely a backend és frontend Docker image-eket TAR formátumban, valamint a `deploy/release-state.yaml` manifestet tartalmazza. A csomag 14 napig tölthető le a GitHub Actions felületéről. Az SBOM-fájlok külön `sbom-reports` artifactként érhetők el.

A [kiadási manifest](deploy/release-state.yaml) rögzíti a kívánt verziót, az előző stabil verziót, a szolgáltatások image-eit és a rollback szabályát. Jelenleg a kiadási verzió fixen `1.0.0`, a telepítés manuális, automatikus állapotszinkronizálás nincs konfigurálva. A Trivy vizsgálat jelentést készít, de a talált sérülékenységek önmagukban nem állítják le a pipeline-t.

## Architektúra és megjegyzések

* **Szolgáltatások:** `mongo` (`mongo:7`), `redis` (`redis:7-alpine`), `backend` (`./backend/Dockerfile`), `frontend` (`./frontend/Dockerfile`).
* **CORS:** A backend a `CORS_ORIGIN` környezeti változón keresztül (alapértelmezetten `http://localhost:8080`) engedélyezi a frontend felől érkező kéréseket.
* **Fejlesztési ütemterv:** A jegyvásárlási folyamat párhuzamos kéréseinek kezelése **Redis / Redlock** elosztott zárolással a következő fejlesztési fázisban kerül bevezetésre.