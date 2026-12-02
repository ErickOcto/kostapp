# KostApp — Boarding House (Kost) Management

CAK3EAB3 Distributed and Cloud Computing · Assignment 11, Question 2 · Group 2 · IF-48-INT

KostApp lets a kost **owner** manage rooms, tenants and monthly rent in one place, and lets a **tenant** see their bill and upload proof of payment. This repository contains the **front-end** and the **back-end**, which talk to each other only over **HTTP (REST + JSON)**.

```
kostapp/
├── backend/            Node.js + Express REST API (stateless, JWT auth)
│   ├── src/
│   │   ├── server.js          entry point
│   │   ├── app.js             routes, CORS, error handling, /api/health
│   │   ├── store.js           in-memory store loaded from seed JSON
│   │   ├── data/seed.json     hardcoded data: owners, rooms, tenants, payments
│   │   ├── middleware/auth.js JWT sign/verify + role guard
│   │   └── routes/            auth, rooms, tenants, payments, dashboard, me
│   └── test/api.test.js       HTTP tests (node --test)
├── frontend/           React + Vite single-page app, builds to static files (dist/)
│   ├── public/config.js       runtime API URL (edit on the server, no rebuild)
│   └── src/pages/             Login, Register, Dashboard, Rooms, Tenants, Payments, TenantHome
└── deploy/             nginx config + systemd unit for EC2
```

## How it maps to Assignments 9 and 10

| Requirement | Where it is |
|---|---|
| 3 entities with full CRUD: Room, Tenant, Payment (FR1) | `routes/rooms.js`, `routes/tenants.js`, `routes/payments.js` |
| No database, data hardcoded as JSON | `src/data/seed.json` → loaded into memory by `store.js` |
| Login, owner/tenant roles, register (FR2) | `routes/auth.js`, Login and Register pages |
| Assign tenant to room, reject occupied room (FR3, «include» Check Room Availability) | `POST /api/tenants/:id/assign` |
| Check-out returns room to available (FR4) | `POST /api/tenants/:id/checkout` |
| Record payment, amount defaults to room price (FR5) | `POST /api/payments`, Create bill modal, "Record payment" on dashboard |
| Overdue tenants after the 5th (FR6) | `GET /api/overdue`, Dashboard |
| Dashboard: occupancy, income this month, unpaid bills (FR7) | `GET /api/dashboard` |
| Tenant sees own bill + history, uploads proof (FR8) | `GET /api/me/bill`, `POST /api/me/payments/:id/proof` |
| Stateless backend so it can scale behind a load balancer (NFR3) | JWT, no server sessions; `GET /api/health` for LB health checks; `X-Instance` header shows which VM answered |
| Tenant sees only their own data (NFR4) | `/api/me/*` is scoped by the id inside the token |
| Main tasks in ≤ 3 clicks (NFR5) | Assign: Assign room → pick → Assign. Record payment: Record payment → Mark as paid |
| Responsive (NFR6) | Sidebar becomes a drawer below 768 px |
| REST API, front-end and back-end separated (NFR7) | `backend/` and `frontend/` are deployed separately |
| Validation: no negative price, no duplicate room numbers (NFR8) | `routes/rooms.js` |
| Static front-end on its own VM (Assignment 10 Q2) | `npm run build` → `frontend/dist/` served by nginx |
| Design from the Assignment 11 Figma wireframes ([Kost Manager Wireframes](https://www.figma.com/design/IZJPK6nyfwtUCfJy7ZxYps)) | `frontend/src/styles.css`: Deep Teal #0F766E, Bricolage Grotesque headings, Inter body, monospace for room codes and dates. Fonts are bundled (no Google Fonts call). Screenshots in `docs/screenshots/` |

## Run locally

Requirements: Node.js 20 or newer.

```bash
# 1. Back-end (http://localhost:3000)
cd backend
npm install
npm start            # or: npm run dev   (auto-restart)
npm test             # 9 HTTP tests

# 2. Front-end (http://localhost:5173), in a second terminal
cd frontend
npm install
npm run dev          # Vite proxies /api to localhost:3000
```

Sample accounts (from `seed.json`):

| Role | Login | Password |
|---|---|---|
| Owner | `owner@kostapp.id` or `owner` | `owner123` |
| Tenant | `andi@email.com` or `andi` | `andi123` |
| Other tenants | `rina`, `siti`, `budi`, `dewi`, `fajar` | `<name>123` |

Tip: overdue tenants only appear after the 5th of the month. To demo it on any day, start the API with `TODAY=2026-12-10 npm start`.

## Back-end configuration (environment variables)

Set them in the shell, in the systemd unit, or copy `backend/.env.example` to `backend/.env` and run `npm run start:env`.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | API port |
| `JWT_SECRET` | insecure dev value | **Must be set, and identical on every backend VM** behind the load balancer |
| `JWT_EXPIRES_IN` | `8h` | Token lifetime |
| `CORS_ORIGIN` | allow all | Front-end origin(s), comma separated, e.g. `http://13.212.10.20` |
| `UPLOAD_DIR` | `backend/uploads` | Where payment proofs are saved |
| `TODAY` | real date (Asia/Jakarta) | Override "today" for demos/tests |

## API reference

All endpoints are under `/api`. Send `Authorization: Bearer <token>` except for login, register and health.

| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/health` | – | Health check for the load balancer |
| POST | `/auth/login` | – | `{ identifier, password }` → `{ token, user }` |
| POST | `/auth/register` | – | `{ name, email, password, role }` |
| GET | `/auth/me` | any | Current user |
| GET | `/rooms?q=&status=` | owner | List rooms + summary |
| POST / PUT / DELETE | `/rooms`, `/rooms/:id` | owner | Create / update / delete room |
| GET | `/tenants?q=&status=active\|unassigned` | owner | List tenants |
| POST / PUT / DELETE | `/tenants`, `/tenants/:id` | owner | Create / update / delete tenant |
| POST | `/tenants/:id/assign` | owner | `{ room_id }` → room becomes occupied |
| POST | `/tenants/:id/checkout` | owner | Room becomes available |
| GET | `/payments?month=&status=&tenant_id=` | owner | List bills |
| POST | `/payments` | owner | `{ tenant_id, month, amount?, status? }` |
| PUT / DELETE | `/payments/:id` | owner | Update / delete bill |
| PATCH | `/payments/:id/mark-paid` | owner | Mark bill paid (paid date = today) |
| GET | `/dashboard` | owner | KPIs, overdue list, recent payments |
| GET | `/overdue` | owner | Overdue tenants |
| GET | `/me/bill` | tenant | My room, current bill, history |
| POST | `/me/payments/:id/proof` | tenant | multipart field `proof` (JPG/PNG/WEBP/PDF, ≤ 1 MB) |
| GET | `/proofs/:paymentId` | owner, or the bill's tenant | Download proof file |

Example:

```bash
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"identifier":"owner","password":"owner123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s localhost:3000/api/dashboard -H "Authorization: Bearer $TOKEN"
```

## Deploy on AWS EC2 (matches the Assignment 10 architecture)

```
Browser ──1. load page──▶ Front-end VM (nginx, static dist/)
   └─────2. API calls───▶ Load balancer (round-robin) ──▶ Backend VM-1 / VM-2 (Node, port 3000)
```

**Backend VM(s)** (Ubuntu):

```bash
sudo apt update && sudo apt install -y nodejs npm   # or install Node 20+ via NodeSource
git clone <this-repo> && cd kostapp/backend && npm ci --omit=dev
sudo cp ../deploy/kostapp-api.service /etc/systemd/system/
sudo nano /etc/systemd/system/kostapp-api.service    # set JWT_SECRET and CORS_ORIGIN
sudo systemctl daemon-reload && sudo systemctl enable --now kostapp-api
curl localhost:3000/api/health
```

Load balancer target group: port 3000, health check path `/api/health`. Security group: allow port 3000 only from the load balancer.

**Front-end VM**:

```bash
cd kostapp/frontend && npm ci && npm run build        # or build locally and copy dist/
sudo apt install -y nginx
sudo cp -r dist/* /var/www/html/
sudo cp ../deploy/nginx-frontend.conf /etc/nginx/sites-available/default && sudo systemctl reload nginx
```

Then point the front-end at the backend: edit `/var/www/html/config.js` and set `API_URL` to the load balancer address (e.g. `http://kostapp-api-lb-123.ap-southeast-1.elb.amazonaws.com`). Alternatively, leave it empty and let nginx proxy `/api` (see the commented block in `deploy/nginx-frontend.conf`).

## Known limitations (on purpose, for this course stage)

- **Data lives in memory per process.** The course forbids a database for now, so each backend VM has its own copy of `seed.json`. Behind a round-robin load balancer, a change written to VM-1 is not seen by VM-2, and a restart resets data. The fix is the shared relational database (RDS) from Assignment 10 Q5 — `store.js` is the only file that needs to change.
- **Proof uploads are on local disk**, so they share the same problem; move them to shared storage (e.g. S3) when the database is added.
- Not in scope (Assignment 10 table): online payment gateway, complaint/maintenance requests, push reminders.
