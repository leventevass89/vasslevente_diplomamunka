# Rendezvénykezelő rendszer (Docker Compose)

Összetett rendezvénykezelő webalkalmazás konténerizált futtatási környezete (`mongo`, `redis`, `backend`, `frontend` szolgáltatásokkal az `arena_net` Docker hálózaton).

## Előfeltételek

* **Docker** és **Docker Compose** telepítve a gépen.
* Szabad portok a gazdagépen:
  * `8080` – Frontend (Angular + Nginx)
  * `3000` – Backend API (Node.js / Express + TypeScript)
  * `27017` – MongoDB adatbázis (`diplomamunka`)
  * `6379` – Redis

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

## Tesztfiókok

A rendszer kipróbálásához az alábbi előre létrehozott fiókok használhatók (vagy a felületen új felhasználó is regisztrálható):

| Szerepkör | E-mail-cím | Jelszó |
| :--- | :--- | :--- |
| Felhasználó | `teszt.elek@gmail.com` | `TesztElek2005` |
| Rendezvényszervező | `rendezveny.robert@gmail.com` | `Rendezveny3456` |
| Admin | `admin@test.com` | `Admin12345` |


## Folyamatok, megfigyelhetőség és DevOps-dokumentáció

* **Főbb felhasználói folyamatok:**
  1. Felhasználói regisztráció / bejelentkezés és szerepkör-alapú elérés (`Felhasználó`, `Rendezvényszervező`, `Admin`) a webes felületen (`http://localhost:8080`).
  2. Rendezvények böngészése és kezelése a frontend és a backend API (`http://localhost:3000`) segítségével.
  3. **Hiba- és helyreállítási útvonal:** hibás vagy nem kívánt kiadás (`1.0.1`) esetén visszaállítás (`rollback`) az ellenőrzött `1.0.0` verzióra (`APP_VERSION=1.0.0 docker compose up -d --no-deps backend frontend`) és az `/api/health` végpont ellenőrzése.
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



## Architektúra és megjegyzések

* **Szolgáltatások:** `mongo` (`mongo:7`), `redis` (`redis:7-alpine`), `backend` (`./backend/Dockerfile`), `frontend` (`./frontend/Dockerfile`).
* **CORS:** A backend a `CORS_ORIGIN` környezeti változón keresztül (alapértelmezetten `http://localhost:8080`) engedélyezi a frontend felől érkező kéréseket.
* **Fejlesztési ütemterv:** A jegyvásárlási folyamat párhuzamos kéréseinek kezelése **Redis / Redlock** elosztott zárolással a következő fejlesztési fázisban kerül bevezetésre.