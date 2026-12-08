// Quick end-to-end API check. Run with the server up: node scripts/smoke.js
const B = process.env.API || 'http://localhost:5000/api/v1';
const call = async (method, path, body, token) => {
  const r = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: r.status, cache: r.headers.get('x-cache'), body: await r.json().catch(() => ({})) };
};
const show = (label, r) => console.log(label.padEnd(34), r.status, r.cache || '', JSON.stringify(r.body).slice(0, 110));

(async () => {
  const email = `t${Date.now()}@x.com`;
  show('register (role=doctor ignored)', await call('POST', '/auth/register', { name: 'T', email, password: 'secret1', phone: '9876543210', role: 'doctor' }));
  show('register duplicate', await call('POST', '/auth/register', { name: 'T', email, password: 'secret1' }));
  show('register bad phone', await call('POST', '/auth/register', { name: 'T', email: 'a' + email, password: 'secret1', phone: '12' }));
  const p = await call('POST', '/auth/login', { email, password: 'secret1' });
  show('login patient', p);
  const pt = p.body.token;
  const d = await call('POST', '/auth/login', { email: 'doctor@medislot.com', password: 'doctor123' });
  const dt = d.body.token;
  show('login wrong pw', await call('POST', '/auth/login', { email, password: 'nope' }));
  const docs = await call('GET', '/doctors'); show('doctors #1', docs);
  show('doctors #2', await call('GET', '/doctors'));
  const avail = docs.body.data.find((x) => x.isAvailable);
  const off = docs.body.data.find((x) => !x.isAvailable);
  const date = new Date(Date.now() + (5 + Math.floor(Math.random() * 3000)) * 864e5).toISOString().slice(0, 10);
  show('book no token', await call('POST', '/appointments', {}));
  show('book invalid body', await call('POST', '/appointments', { doctorId: 'x' }, pt));
  show('book past date', await call('POST', '/appointments', { doctorId: avail._id, date: '2020-01-01', timeSlot: '09:00' }, pt));
  show('book unavailable doctor', await call('POST', '/appointments', { doctorId: off._id, date, timeSlot: '09:00' }, pt));
  const slot = '10' + ':00';
  const a = await call('POST', '/appointments', { doctorId: avail._id, date, timeSlot: slot, visitType: 'video', fee: 1 }, pt);
  show('book video (fee ignored)', a);
  show('book clash 409', await call('POST', '/appointments', { doctorId: avail._id, date, timeSlot: slot }, pt));
  show('book as doctor 403', await call('POST', '/appointments', { doctorId: avail._id, date, timeSlot: '11:00' }, dt));
  show('my appointments', await call('GET', '/appointments/my', null, pt));
  const id = a.body.data._id;
  show('status skip -> 400', await call('PATCH', `/appointments/${id}/status`, { status: 'completed' }, dt));
  show('status next', await call('PATCH', `/appointments/${id}/status`, null, dt));
  show('cancel non-booked 400', await call('PATCH', `/appointments/${id}/cancel`, null, pt));
  const a2 = await call('POST', '/appointments', { doctorId: avail._id, date, timeSlot: '11:00' }, pt);
  const other = await call('POST', '/auth/register', { name: 'O', email: 'o' + email, password: 'secret1' });
  const ot = (await call('POST', '/auth/login', { email: 'o' + email, password: 'secret1' })).body.token;
  show('cancel not owner 403', await call('PATCH', `/appointments/${a2.body.data._id}/cancel`, null, ot));
  show('cancel own 200', await call('PATCH', `/appointments/${a2.body.data._id}/cancel`, null, pt));
  show('rebook cancelled slot 201', await call('POST', '/appointments', { doctorId: avail._id, date, timeSlot: '11:00' }, ot));
  show('bad id CastError 400', await call('PATCH', '/appointments/abc/cancel', null, pt));
  show('toggle doctor as patient 403', await call('PATCH', `/doctors/${avail._id}`, null, pt));
  show('toggle doctor 200', await call('PATCH', `/doctors/${avail._id}`, null, dt));
  show('doctors after toggle (MISS)', await call('GET', '/doctors'));
  show('toggle back', await call('PATCH', `/doctors/${avail._id}`, null, dt));
  show('unknown route 404', await call('GET', '/nope'));
})();
