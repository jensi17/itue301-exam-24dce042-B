// Books one appointment so the server console shows the POST log line before [REMINDER] done.
const B = process.env.API || 'http://localhost:5000/api/v1';
const h = (t) => ({ 'Content-Type': 'application/json', ...(t && { Authorization: `Bearer ${t}` }) });
(async () => {
  const { token } = await (await fetch(B + '/auth/login', { method: 'POST', headers: h(), body: JSON.stringify({ email: 'patient@medislot.com', password: 'patient123' }) })).json();
  const docs = (await (await fetch(B + '/doctors')).json()).data.filter((d) => d.isAvailable);
  const slots = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30'];
  const date = new Date(Date.now() + 30 * 864e5 + Math.floor(Math.random() * 300) * 864e5).toISOString().slice(0, 10);
  const r = await fetch(B + '/appointments', { method: 'POST', headers: h(token), body: JSON.stringify({ doctorId: docs[0]._id, date, timeSlot: slots[Math.floor(Math.random()*8)], visitType: 'in-person' }) });
  console.log('Client received', r.status, (await r.json()).data?.appointmentNo);
})();
