// Fires 5 simultaneous bookings for the same slot: exactly one must succeed (201), the rest 409.
const B = process.env.API || 'http://localhost:5000/api/v1';
const h = (t) => ({ 'Content-Type': 'application/json', ...(t && { Authorization: `Bearer ${t}` }) });
(async () => {
  const { token } = await (await fetch(B + '/auth/login', { method: 'POST', headers: h(), body: JSON.stringify({ email: 'patient@medislot.com', password: 'patient123' }) })).json();
  const docs = (await (await fetch(B + '/doctors')).json()).data.filter((d) => d.isAvailable);
  const date = new Date(Date.now() + 400 * 864e5 + Math.floor(Math.random() * 300) * 864e5).toISOString().slice(0, 10);
  const body = JSON.stringify({ doctorId: docs[0]._id, date, timeSlot: '12:30' });
  const results = await Promise.all(Array.from({ length: 5 }, () => fetch(B + '/appointments', { method: 'POST', headers: h(token), body }).then((r) => r.status)));
  console.log('Statuses:', results.join(', '));
})();
