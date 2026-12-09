# AI-támogatott munkafolyamat szakmai ellenőrzése

## 1. Hol használtunk AI-támogatást?
- A CI/CD workflow (`.github/workflows/ci.yml`), a `/metrics` metrikavégpont, a füstteszt-kiegészítések, a rollback-ellenőrző parancsok, valamint a `docs/` dokumentációk vázlatának összeállításában.

## 2. Szakmai ellenőrzések és manuális beavatkozások
- **Füstteszt és TypeScript importok:** a `smoke.test.ts` és a `backend/package.json` tesztparancsának (`tsx --test src/smoke.test.ts`) és `./server.js` importjának ellenőrzése és futtatása (`npm run build && npm test`).
- **Környezeti és portellenőrzés:** a Docker Desktop állapotának, a `3000`-es portfoglalás elhárításának, valamint az `1.0.0 -> 1.0.1 -> 1.0.0` rollback tényleges lefuttatásának és `/api/health` / `/metrics` válaszainak élő ellenőrzése.
- **CI és dokumentáció áttekintése:** a GitHub Actions futások (`#1`, `#2`) zöld státuszának ellenőrzése és a dokumentumok összevetése a rendszer tényleges működésével.
