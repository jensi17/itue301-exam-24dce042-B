// Records 3 MISS and 3 HIT response times for GET /doctors (server must be running).
const B = process.env.API || 'http://localhost:5000/api/v1';
const j = (r) => r.json();
const post = (p, body, t) => fetch(B + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(t && { Authorization: `Bearer ${t}` }) }, body: JSON.stringify(body) }).then(j);

async function timedGet() {
  const t0 = performance.now();
  const r = await fetch(B + '/doctors');
  await r.json();
  return { cache: r.headers.get('x-cache'), ms: performance.now() - t0 };
}

(async () => {
  const { token } = await post('/auth/login', { email: 'doctor@medislot.com', password: 'doctor123' });
  const list = await (await fetch(B + '/doctors')).json();
  const id = list.data[0]._id;
  const toggle = () => fetch(`${B}/doctors/${id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });
  const miss = [], hit = [];
  for (let i = 0; i < 3; i++) {
    await toggle(); // invalidates the cache -> next GET is a MISS
    miss.push(await timedGet());
    hit.push(await timedGet());
  }
  await toggle(); // 3 toggles in the loop + 1 here = even, so availability is restored
  const avg = (a) => (a.reduce((s, x) => s + x.ms, 0) / a.length).toFixed(2);
  console.log('| Run | MISS (ms) | HIT (ms) |\n|-----|-----------|----------|');
  miss.forEach((m, i) => console.log(`| ${i + 1} | ${m.ms.toFixed(2)} (${m.cache}) | ${hit[i].ms.toFixed(2)} (${hit[i].cache}) |`));
  console.log(`| **Average** | **${avg(miss)}** | **${avg(hit)}** |`);
})();
