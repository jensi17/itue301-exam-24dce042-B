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
| POST | /appointments | Patient |
| GET | /appointments/my | Patient |
| PATCH | /appointments/:id/cancel | Owner only |
| PATCH | /appointments/:id/status | Doctor |

Middleware (each in `backend/middleware/`): `requestLogger` (global), `authGuard`, `authorize(...roles)`, `validateAppointment`, plus a 404 handler and a global error handler. A smoke test of every endpoint is in `backend/scripts/smoke.js` (`node scripts/smoke.js` with the server running).

## Richardson Maturity Model
**Level 2.** The API models resources as nouns (`/doctors`, `/appointments`) and uses the right HTTP verbs and status codes (201, 400, 401, 403, 404, 409) instead of one RPC endpoint.
It does not reach Level 3 because responses carry no hypermedia links (HATEOAS) telling the client what it can do next.

## Performance: lazy-loaded Doctor Panel (Task 2)
`npm run build` in `frontend/`, main JS bundle size:

| Build | Main JS bundle | Separate chunk |
|-------|----------------|----------------|
| Before lazy loading (static import of DoctorPanel) | 269.30 kB (gzip 85.39 kB) | none |
| After lazy loading (`React.lazy` + `Suspense`) | 270.70 kB (gzip 85.99 kB) | `DoctorPanel-*.js` 0.46 kB |

The panel is currently a tiny placeholder, so the main bundle does not shrink; the point is that it is now emitted as its own chunk (`DoctorPanel-*.js`) that the browser downloads only when `/doctor` is opened. The saving grows as the panel gets heavier. (The small increase in the main bundle is the lazy/Suspense loader code.)
