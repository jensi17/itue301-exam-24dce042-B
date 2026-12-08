// API integration tests. Requires the server to be running and seeded.
// Run from backend/: node --test tests/
const { test, describe, before } = require('node:test');
const assert = require('node:assert/strict');

const API = process.env.API || 'http://localhost:5000/api/v1';

// Sends a JSON request and returns { status, headers, body }.
async function call(method, path, body, token) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }
  return { status: res.status, headers: res.headers, body: parsed };
}

// Shared state filled in by the setup hook and the booking tests (run in order).
const state = {};

describe('MediSlot API', () => {
  before(async () => {
    const patient = await call('POST', '/auth/login', { email: 'patient@medislot.com', password: 'patient123' });
    const doctor = await call('POST', '/auth/login', { email: 'doctor@medislot.com', password: 'doctor123' });
    state.patientToken = patient.body && patient.body.token;
    state.doctorToken = doctor.body && doctor.body.token;
    assert.ok(state.patientToken, 'patient login failed; is the server running and seeded?');
    assert.ok(state.doctorToken, 'doctor login failed; is the server running and seeded?');
  });

  // --- Auth ---

  test('register creates a patient and ignores requested role', async () => {
    const email = `t${Date.now()}@test.com`;
    const res = await call('POST', '/auth/register', {
      name: 'Test User',
      email,
      password: 'secret1',
      phone: '9876543210',
      role: 'doctor',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.role, 'patient');
    assert.equal(Object.hasOwn(res.body.data, 'password'), false);
  });

  test('register with an existing email returns 409', async () => {
    const email = `dup${Date.now()}@test.com`;
    const body = { name: 'Dup User', email, password: 'secret1', phone: '9876543210' };
    const first = await call('POST', '/auth/register', body);
    assert.equal(first.status, 201);
    const second = await call('POST', '/auth/register', body);
    assert.equal(second.status, 409);
  });

  test('register with an invalid phone returns 400', async () => {
    const res = await call('POST', '/auth/register', {
      name: 'Bad Phone',
      email: `phone${Date.now()}@test.com`,
      password: 'secret1',
      phone: '12',
    });
    assert.equal(res.status, 400);
  });

  test('login with a wrong password returns 401', async () => {
    const res = await call('POST', '/auth/login', { email: 'patient@medislot.com', password: 'wrong-pass' });
    assert.equal(res.status, 401);
  });

  test('login with correct credentials returns 200 and a token', async () => {
    const res = await call('POST', '/auth/login', { email: 'patient@medislot.com', password: 'patient123' });
    assert.equal(res.status, 200);
    assert.equal(typeof res.body.token, 'string');
  });

  // --- Doctors and caching ---

  test('GET /doctors returns an array and sets X-Cache, then HITs on the next call', async () => {
    const first = await call('GET', '/doctors');
    assert.equal(first.status, 200);
    assert.ok(Array.isArray(first.body.data));
    assert.ok(['MISS', 'HIT'].includes(first.headers.get('x-cache')));

    const second = await call('GET', '/doctors');
    assert.equal(second.headers.get('x-cache'), 'HIT');
  });

  // --- Appointment validation ---

  test('POST /appointments without a token returns 401', async () => {
    const res = await call('POST', '/appointments', {
      doctorId: '000000000000000000000000',
      date: '2030-01-01',
      timeSlot: '09:00',
    });
    assert.equal(res.status, 401);
  });

  test('POST /appointments with a past date returns 400', async () => {
    const doctors = await call('GET', '/doctors');
    const res = await call(
      'POST',
      '/appointments',
      { doctorId: doctors.body.data[0]._id, date: '2020-01-01', timeSlot: '09:00' },
      state.patientToken
    );
    assert.equal(res.status, 400);
  });

  // --- Booking lifecycle ---

  test('patient books a video visit at 80% fee and gets a duplicate 409', async () => {
    const doctors = await call('GET', '/doctors');
    const doctor = doctors.body.data.find((d) => d.isAvailable);
    assert.ok(doctor, 'no available doctor in seed data');

    // Random date 400-3400 days ahead so repeated runs do not collide with earlier bookings.
    const date = new Date(Date.now() + (400 + Math.floor(Math.random() * 3000)) * 864e5)
      .toISOString()
      .slice(0, 10);
    const payload = { doctorId: doctor._id, date, timeSlot: '09:00', visitType: 'video', fee: 1 };

    const booked = await call('POST', '/appointments', payload, state.patientToken);
    assert.equal(booked.status, 201);
    assert.equal(booked.body.data.fee, Math.round(doctor.consultationFee * 0.8)); // client fee of 1 is ignored
    assert.ok(booked.body.data.appointmentNo.startsWith('MS'));
    state.appointmentId = booked.body.data._id;

    const again = await call('POST', '/appointments', payload, state.patientToken);
    assert.equal(again.status, 409);
  });

  test('doctor cannot skip a status step (booked -> completed) and gets 400', async () => {
    assert.ok(state.appointmentId, 'booking test must run first');
    const res = await call(
      'PATCH',
      `/appointments/${state.appointmentId}/status`,
      { status: 'completed' },
      state.doctorToken
    );
    assert.equal(res.status, 400);
  });

  test('doctor advances booked -> checked-in with no body', async () => {
    assert.ok(state.appointmentId, 'booking test must run first');
    const res = await call('PATCH', `/appointments/${state.appointmentId}/status`, undefined, state.doctorToken);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'checked-in');
  });

  test('patient cannot cancel a checked-in appointment (400)', async () => {
    assert.ok(state.appointmentId, 'booking test must run first');
    const res = await call('PATCH', `/appointments/${state.appointmentId}/cancel`, undefined, state.patientToken);
    assert.equal(res.status, 400);
  });

  // --- Authorization and not-found ---

  test('patient cannot update a doctor (PATCH /doctors/:id returns 403)', async () => {
    const doctors = await call('GET', '/doctors');
    const res = await call('PATCH', `/doctors/${doctors.body.data[0]._id}`, undefined, state.patientToken);
    assert.equal(res.status, 403);
  });

  test('unknown route returns 404 with success false', async () => {
    const res = await call('GET', '/nope');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
