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

_(Full documentation, measurements and analysis are added as the project progresses.)_
