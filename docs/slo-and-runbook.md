# Megfigyelhetoseg, SLI/SLO es uzemeltetesi futaskonyv

## 1. Megfigyelhetosegi pontok es naplozas
- **Healthcheck (/api/health):** JSON statusz (ok) es uptime ellenorzes, amelyet a Docker Compose healthcheck is hasznal.
- **Metrikak (/metrics):** http_requests_total, http_5xx_errors_total, http_request_duration_ms_sum, http_request_duration_ms_avg, process_uptime_seconds, process_resident_memory_bytes.
- **Kontenernaplok:** docker compose logs -f backend frontend mongo redis.

## 2. SLI / SLO kuszobertekek
| Mutato (SLI) | Cel (SLO) | Riasztasi / beavatkozasi kuszob |
| --- | --- | --- |
| Rendelkezesre allas (/api/health 200 OK) | >= 99.5% | Sikertelen healthcheck vagy kontener restart ciklus |
| Atlagos API valaszido (http_request_duration_ms_avg) | <= 250 ms | Tartosan > 500 ms terheles alatt |
| Szerveroldali hibarata (http_5xx_errors_total / http_requests_total) | < 1.0% | > 2.0% barmely 5 perces ablakban |

## 3. Helyreallitasi es rollback eljaras
1. Ellenorizd a kontenerek allapotat: docker compose ps es docker compose logs --tail=100 backend.
2. Ha az uj verzio (1.0.1) hibas vagy lassu, allitsd vissza az elozo, ellenorzott verziot (1.0.0):
   APP_VERSION=1.0.0 docker compose up -d --no-deps backend frontend
   curl -s http://localhost:3000/api/health
3. Adatvesztes nelkuli ujrainditashoz a perzisztens volume-ok (mongo_data, redis_data, backend_uploads) megmaradnak; ne hasznald a docker compose down -v parancsot mentett adat mellett.

## 4. Meresi eredmenyek es SLO-osszevetes
- Futtatott parancsok:
  - `curl -s http://localhost:3000/api/health`
  - `curl -s http://localhost:3000/metrics`
- `/api/health` valasz:
  `{"status":"ok","uptime":44.187419054}`
- `/metrics` ertekei a meres idopontjaban:
  - `http_requests_total`: `3`
  - `http_5xx_errors_total`: `0`
  - `http_request_duration_ms_sum`: `11`
  - `http_request_duration_ms_avg`: `3.67`
  - `process_uptime_seconds`: `44.87`
  - `process_resident_memory_bytes`: `88166400` (~84,08 MiB RSS)
- SLO-osszevetes:
  - **Rendelkezesre allas (`>= 99.5%` SLO):** a `/api/health` `200 OK` (`status: "ok"`) valaszt adott, a folyamat fut (`process_uptime_seconds: 44.87`).
  - **Valaszido (`<= 250 ms` SLO):** a `http_request_duration_ms_avg` erteke `3.67 ms`, ami messze a `<= 250 ms` celertek alatt van.
  - **Hibarata (`< 1.0%` SLO):** a `http_5xx_errors_total` erteke `0` (`0 / 3 = 0%`), ami teljesiti a `< 1.0%` SLO-t.
 ezt hova írjam?
