# Twelve-Factor App Implementation in KostApp

This guide summarizes how the first three **Twelve-Factor App** principles are applied in `kostapp` for local development and learning.

---

## 1. Codebase
> *One codebase tracked in revision control, many deploys.*

- Both `backend/` and `frontend/` live in a single Git repository (`main` branch).
- Environment-specific files (`.env`, `.env.*`), `node_modules/`, and build outputs (`dist/`) are excluded in `.gitignore`, while `.env.example` templates remain tracked so any developer can run the same codebase locally.

---

## 2. Dependencies
> *Explicitly declare and isolate dependencies.*

- **Backend** ([`backend/package.json`](../backend/package.json) & `backend/package-lock.json`): declares exact runtime requirements (`"node": ">=20"`) and dependencies (`express`, `jsonwebtoken`, `bcryptjs`, `cors`, `multer`, `dotenv`).
- **Frontend** ([`frontend/package.json`](../frontend/package.json) & `frontend/package-lock.json`): declares `"node": ">=20"` and all React/Vite/font packages.
- No global packages are required. Install isolated, reproducible dependencies from the lockfile with:
  ```bash
  cd backend && npm ci
  cd ../frontend && npm ci
  ```

---

## 3. Config (Development Configuration)
> *Store config in the environment.*

All configuration that varies between environments (ports, secrets, CORS origins, upload paths, API URLs, time zone) is read from environment variables rather than hardcoded across source files.

### Backend (`backend/`)
- [`backend/src/config.js`](../backend/src/config.js) loads `.env` via `dotenv` (without overriding shell/test env vars) and exports a single `config` object used by `server.js`, `app.js`, `middleware/auth.js`, `uploads.js`, and `utils.js`.
- Template: [`backend/.env.example`](../backend/.env.example) → copy to `backend/.env` for local development:
  ```bash
  cp backend/.env.example backend/.env
  cd backend && npm start
  ```

### Frontend (`frontend/`)
- [`frontend/vite.config.js`](../frontend/vite.config.js) uses Vite's `loadEnv` to read `VITE_PORT` and `VITE_API_PROXY` from `frontend/.env`.
- [`frontend/src/lib/config.js`](../frontend/src/lib/config.js) centralizes `VITE_API_URL`, `VITE_APP_TZ`, and runtime `window.__KOSTAPP_CONFIG__` for `api.js` and `format.js`.
- Template: [`frontend/.env.example`](../frontend/.env.example) → copy to `frontend/.env` for local development:
  ```bash
  cp frontend/.env.example frontend/.env
  cd frontend && npm run dev
  ```
