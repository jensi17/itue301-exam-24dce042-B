# MediSlot – Clinic Appointment Booking System

ITUE301 Practical Examination · Set B · Roll No: 24DCE042

A full-stack platform where patients book and track appointments, doctors move
patients through a visit, and frequently read data is cached.

**Stack:** React (Vite) + React Router · Express.js · MongoDB + Mongoose · node-cache · EventEmitter

## Project structure

```
24dce042/
├── backend/    Express API (server.js, models, middleware, routes, events, listeners)
└── frontend/   React app (Vite)
```

## Prerequisites
- Node.js 18+
- MongoDB running locally (default `mongodb://127.0.0.1:27017`)

## MongoDB setup
1. Install MongoDB Community Server and start the service (`mongod`).
2. Copy `backend/.env.example` to `backend/.env` and adjust `MONGO_URI`, `JWT_SECRET`, `PORT`.
3. Seed sample data: `cd backend && npm run seed`.

## Run the backend
```
cd backend
npm install
npm start        # or: node server.js
```

## Run the frontend
```
cd frontend
npm install
copy .env.example .env     # sets VITE_API_URL
npm run dev
```

## Demo accounts (after `npm run seed`)
| Role | Email | Password |
|------|-------|----------|
| doctor | doctor@medislot.com | doctor123 |
| patient | patient@medislot.com | patient123 |

The register endpoint always creates a `patient`; the doctor account is created by the seed script (role set directly in MongoDB).

## REST API (`/api/v1`)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /doctors | Public (cached 60 s) |
| PATCH | /doctors/:id | Doctor |
| GET | /appointments | Doctor (all visits, used by Doctor Panel) |
| POST | /appointments | Patient |
| GET | /appointments/my | Patient |
| PATCH | /appointments/:id/cancel | Owner only |
| PATCH | /appointments/:id/status | Doctor |

Middleware (each in `backend/middleware/`): `requestLogger` (global), `authGuard`, `authorize(...roles)`, `validateAppointment`, plus a 404 handler and a global error handler. Postman/Thunder Client can be used the same way; an automated check of every endpoint is in `backend/scripts/smoke.js` (`node scripts/smoke.js` with the server running).

## Richardson Maturity Model
**Level 2.** The API models resources as nouns (`/doctors`, `/appointments`) and uses the right HTTP verbs and status codes (201, 400, 401, 403, 404, 409) instead of one RPC endpoint.
It does not reach Level 3 because responses carry no hypermedia links (HATEOAS) telling the client what it can do next.

## Performance: lazy-loaded Doctor Panel (Task 2)
`npm run build` in `frontend/`, main JS bundle size:

| Build | Main JS bundle | Separate chunk |
|-------|----------------|----------------|
| Before lazy loading (static import of DoctorPanel) | 271.09 kB (gzip 85.65 kB) | none |
| After lazy loading (`React.lazy` + `Suspense`) | 270.74 kB (gzip 86.01 kB) | `DoctorPanel-*.js` 2.28 kB (gzip 0.93 kB) |

The Doctor Panel is split into its own chunk, which the browser downloads only when `/doctor` is opened. The main bundle shrinks only slightly because the panel is small; the saving grows as the panel grows.

## Task 4 – Business rules & error mapping
- `POST /appointments`: 400 if doctor missing/unavailable, 409 if the doctor already has a non-cancelled booking on that date + slot, fee computed on the server (video = 80 %, rounded), unique `appointmentNo` (`MS` + timestamp + 4 random digits), dates stored at midnight UTC.
- Race safety: besides the `findOne` clash check, active bookings carry a sparse unique `slotKey` (doctor|date|slot) that is removed on cancel, so the database rejects simultaneous double bookings. `node backend/scripts/race-test.js` fires 5 parallel bookings for one slot: result `201, 409, 409, 409, 409`.
- Cancel only when `booked` (else 400); a cancelled slot can be booked again. Status moves forward only (`booked → checked-in → in-consultation → completed`); skipped/backward moves return 400.
- Compound indexes on `Appointment`: `{ doctorId, date, timeSlot }` and `{ patientId, date: -1 }`.
- Database errors are mapped by the global error handler, never leaked raw:

| Error | Example | Response |
|-------|---------|----------|
| `ValidationError` | register with phone `12` | 400 `{"success":false,"message":"Validation failed","errors":["Phone must be a 10-digit number"]}` |
| Duplicate key (11000) | register an existing email | 409 `{"success":false,"message":"Duplicate value: email already exists"}` |
| `CastError` | invalid ObjectId in a path/body | 400 `{"success":false,"message":"Invalid ... "}` |

## Task 5 – Caching, events and scaling
### (a)/(b) node-cache on `GET /doctors` (key `doctors:all`, TTL 60 s)
The response carries `X-Cache: MISS` (from MongoDB) or `HIT` (from cache). `PATCH /doctors/:id` calls `cache.del('doctors:all')`, so the next GET is a MISS with the updated availability.

Measured with `node backend/scripts/measure-cache.js` (client-side, includes Node fetch overhead) and from the server's `requestLogger` lines (server-side processing time):

| Run | MISS client (ms) | HIT client (ms) | MISS server (ms) | HIT server (ms) |
|-----|------------------|-----------------|------------------|-----------------|
| 1 | 14.44 | 13.31 | 2.1 | 0.5 |
| 2 | 14.19 | 6.36 | 2.0 | 0.5 |
| 3 | 15.40 | 13.45 | 1.9 | 0.5 |
| **Average** | **14.68** | **11.04** | **2.0** | **0.5** |

Interpretation: a cache HIT skips the MongoDB query, cutting server processing time by about 75 % (2.0 ms → 0.5 ms); the client-side gap is smaller because network/client overhead dominates on localhost with only four doctors, and it grows with a larger collection and real network latency.

### (c) Event-driven reminder
`events/appointmentEvents.js` exports one shared instance of a class extending `EventEmitter`. After an appointment is saved and the 201 is sent, `appointment-booked` is emitted; `listeners/reminderListener.js` (required once in `server.js`) simulates a 2-second SMS with `[REMINDER] start` / `[REMINDER] done` logs and a `try/catch`, so a failing listener can never crash the server. Console evidence (`docs/evidence/server-console-reminder.txt`):

```
[REMINDER] start 2026-12-08T08:07:49.549Z - MS17967172695404184 with Dr. Priya Patel on 2027-07-20 at 11:30
[POST] [/api/v1/appointments] [201] [16.2 ms]
[REMINDER] done  2026-12-08T08:07:51.552Z - SMS sent for MS17967172695404184
```
The POST response (16 ms) is logged about 2 seconds before `[REMINDER] done`, proving the API does not wait for the reminder.

### (d) Scaling analysis (3 instances behind a load balancer)
- **node-cache** is per-process, so each instance holds its own copy: a doctor's availability change invalidates only one instance's cache and the other two serve stale data for up to 60 s. Replace it with a shared cache such as Redis (with pub/sub or a single central key for invalidation).
- **EventEmitter** only reaches listeners in the same process; if the instance that booked crashes before the reminder fires, the job is lost and nothing can retry it. Replace it with a durable message queue (RabbitMQ, or Redis + BullMQ) consumed by workers.
- **Slot-clash check** (`findOne` then `create`) is a race: two instances can both see the slot as free and both insert. Enforce it in the database with a unique index (e.g. a unique partial index on doctor + date + slot for active bookings) and treat the duplicate-key error as 409, or use an atomic upsert/transaction.
- All three come from keeping state inside the process; stateless services keep state (cache, queue, locks) in shared external stores so any instance can handle any request.

## Automated tests
| Where | Command | What it covers |
|-------|---------|----------------|
| backend (server + MongoDB running) | `cd backend && npm test` | 14 API tests: registration rules, auth, cache MISS/HIT, booking fee, 409 clash, forward-only status, cancel rules, role gate, 404 |
| backend | `node scripts/race-test.js` | 5 simultaneous bookings of one slot -> exactly one 201 |
| frontend | `cd frontend && npm test` | 6 vitest unit tests for the fee rule and DD/MM/YYYY date formatting |

## Security notes
- Passwords hashed with bcrypt; password hash is `select: false` and never returned.
- JWT (1 h) verified by `authGuard`; role checks by `authorize(...)`.
- `helmet` security headers, a 10 kb JSON body limit and rate limiting on login/register (100 attempts / 15 min / IP, `AUTH_RATE_LIMIT` to change).
- Secrets live only in `.env` (git-ignored); `.env.example` is committed.

## Example requests (curl)
```
curl -X POST http://localhost:5000/api/v1/auth/login -H "Content-Type: application/json"      -d '{"email":"patient@medislot.com","password":"patient123"}'

curl http://localhost:5000/api/v1/doctors -i          # X-Cache: MISS, then HIT

curl -X POST http://localhost:5000/api/v1/appointments      -H "Authorization: Bearer <token>" -H "Content-Type: application/json"      -d '{"doctorId":"<id>","date":"2027-01-15","timeSlot":"10:00","visitType":"video"}'
```

## Testing performed
- `node backend/scripts/smoke.js` – 26 API checks (register/login, validation 400, 401/403, clash 409, cancel rules, forward-only status, role gate, cache MISS/HIT, 404). All pass.
- `node backend/scripts/race-test.js` – 5 parallel bookings of one slot → `201, 409, 409, 409, 409`.
- Browser walkthrough: login, live payable fee (₹500 doctor + video = ₹400), booking and slot-taken message, My Appointments loading/filters/cancel (no re-fetch), 401 → automatic logout to `/`, `/doctor` redirects patients to `/my-appointments`, Doctor Panel status moves and availability toggle, mobile (375 px) layout.
- `npm run build` + `npx oxlint` in `frontend/` – clean.

## Evidence files (`docs/evidence/`)
- `build-output-lazy.txt` – build output with the separate `DoctorPanel-*.js` chunk.
- `server-console-reminder.txt` – POST log line appearing before `[REMINDER] done`.

## Environment variables
`backend/.env` (never committed; copy from `.env.example`): `MONGO_URI`, `JWT_SECRET`, `PORT`. `frontend/.env`: `VITE_API_URL`.

## Known limitations
- Doctor accounts are created by the seed script / directly in MongoDB (as the exam specifies); doctors are not linked to a specific `Doctor` record, so any doctor can advance any appointment.
- Reminder SMS is simulated with a 2-second delay (no real SMS provider).

## AI assistance disclosure
Parts of this project were written with an AI coding assistant (permitted by the exam rules). The repository owner reviewed the code and is responsible for it; all commits are made under the owner's Git identity.

## Submission
- Repository: https://github.com/jensi17/itue301-exam-24dce042-B
- Report: `docs/report/24DCE042_SetB_Report.pdf` (screenshots 1-7, taken on Windows)
- Fresh-clone verification: `docs/evidence/fresh-clone-verification.txt`
- Final commit SHA: the latest commit on `main` (see `git log -1`; it is quoted in the submission form).

## Commit history
| SHA | Time (IST) | Message |
|-----|-----------|---------|
| 4c5e7e7 | 13:33 | chore: initialize project structure and development environment |
| 2e1eb36 | 13:37 | feat: implement examination tasks 1 to 3 (React app, Express API, JWT auth) |
| c0feb84 | 13:44 | feat: implement core functionality - caching, event-driven reminders, doctor panel |
| b599927 | 13:56 | feat: race-safe slot booking, shared status colours and remaining features |
| cd118f3 | 13:57 | feat: implement core functionality - caching, event-driven reminders, doctor panel |
| b6710de | 14:08 | docs: add submission checklist and final test evidence |
| 1e8f246 | 14:20 | feat(api): add helmet security headers and auth rate limiting |
| 7e58d4d | 14:32 | test(api): add automated API test suite (npm test) |
| fcbfa60 | 14:44 | feat(ui): doctor panel status filter with live counts |
| c7f3461 | 14:56 | feat(ui): show-password toggle on login and link to bookings after booking |
| 5a69107 | 15:08 | test(ui): add vitest unit tests for fee and date helpers |
| afa2e69 | 15:20 | docs: document automated tests, security notes and example requests |
| 89db240 | 15:31 | docs(report): add Set B screenshot report PDF, screenshots and Postman collection |
