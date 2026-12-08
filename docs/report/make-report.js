// Builds 24DCE042_SetB_Report.pdf from the screenshots in ./screens using headless Chrome.
// Usage: node docs/report/make-report.js
const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

const dir = __dirname;
const shots = path.join(dir, 'screens');
const OUT_PDF = path.join(dir, '24DCE042_SetB_Report.pdf');
const sha = execSync('git rev-parse --short HEAD', { cwd: dir }).toString().trim();

// [file, heading, caption]
const figures = [
  ['1-my-appointments.png', '1. MyAppointmentsPage', 'AppointmentCards with coloured status badges (Booked, Checked-In, Completed, Cancelled), the VIDEO tag, the Cancel button on booked items, and both client-side filters (Status and Visit type) at the top. Data comes from GET /api/v1/appointments/my.'],
  ['2-postman-post-201.png', '2. POST /api/v1/appointments returns 201', 'Postman: a patient books a video visit. The server returns 201 Created with the generated appointmentNo and the server-computed fee (80% of the doctor fee for video).'],
  ['3-postman-409.png', '3. Double-booked slot returns 409', 'Postman: the same doctor, date and time slot sent again returns 409 Conflict with a JSON error message.'],
  ['4a-build-output.png', '4a. npm run build: separate DoctorPanel chunk', 'Vite production build output. DoctorPanel-*.js is emitted as its own chunk, separate from the main index-*.js bundle (React.lazy + Suspense).'],
  ['4b-network-before-doctor.png', '4b. Network tab (3G throttling) before opening /doctor', 'Chrome DevTools, Network tab with the throttling dropdown set to 3G (this Chrome version names the former "Slow 3G" preset "3G"). Only the page, main bundle, CSS and the doctors API call were requested. There is no DoctorPanel chunk yet.'],
  ['4c-network-after-doctor.png', '4c. Network tab (3G throttling) after opening /doctor', 'After navigating to /doctor, DoctorPanel-*.js is downloaded on demand (row "DoctorPanel-DIUxmeKM.js", type script, 1.5 kB transferred), proving the lazy-loaded chunk is fetched only when the route is opened.'],
  ['5a-postman-xcache-miss.png', '5a. GET /api/v1/doctors: X-Cache: MISS', 'Postman response headers for the first request after the server started: X-Cache: MISS (served from MongoDB).'],
  ['5b-postman-xcache-hit.png', '5b. GET /api/v1/doctors: X-Cache: HIT', 'Postman response headers for the second request: X-Cache: HIT (served from node-cache, 60 s TTL).'],
  ['6-console-reminder.png', '6. Server console: POST logged before [REMINDER] done', 'The requestLogger line for POST /api/v1/appointments (201, with its response time) appears before [REMINDER] done, which is logged about 2 seconds later, so the API does not wait for the background SMS reminder.'],
  ['7-compass-appointment.png', '7. MongoDB Compass: saved Appointment document', 'MongoDB Compass showing a saved document in the medislot.appointments collection (appointmentNo, patientId, doctorId, date, timeSlot, visitType, fee, status, timestamps).'],
];

const missing = figures.filter(([f]) => !fs.existsSync(path.join(shots, f))).map(([f]) => f);
if (missing.length) console.log('WARNING missing screenshots:', missing.join(', '));

const img = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(shots, f)).toString('base64');
const pages = figures
  .filter(([f]) => fs.existsSync(path.join(shots, f)))
  .map(([f, h, c]) => `<section class="page"><h2>${h}</h2><img src="${img(f)}"><p>${c}</p></section>`)
  .join('\n');

const html = `<!doctype html><html><head><meta charset="utf-8"><title>24DCE042 Set B Report</title>
<style>
@page { size: A4 landscape; margin: 12mm; }
body { font-family: Segoe UI, Arial, sans-serif; color: #111; margin: 0; }
.page { page-break-after: always; display: flex; flex-direction: column; height: 180mm; }
.page:last-of-type { page-break-after: auto; }
h1 { font-size: 30px; margin: 0 0 6px; } h2 { font-size: 17px; margin: 0 0 8px; }
img { max-width: 100%; max-height: 145mm; object-fit: contain; border: 1px solid #bbb; align-self: center; }
p { font-size: 12.5px; line-height: 1.45; margin: 8px 0 0; }
.cover { justify-content: center; } table { border-collapse: collapse; margin-top: 18px; font-size: 14px; }
td { padding: 5px 16px 5px 0; vertical-align: top; } td:first-child { font-weight: 600; }
</style></head><body>
<section class="page cover"><h1>MediSlot Clinic Appointment Booking System</h1>
<div>ITUE301 Open-Book Practical Examination, Set B, CSPIT, CHARUSAT</div>
<table>
<tr><td>Roll No</td><td>24DCE042</td></tr>
<tr><td>Stack</td><td>React (Vite) + React Router, Express.js, MongoDB + Mongoose, node-cache, EventEmitter</td></tr>
<tr><td>GitHub repository</td><td>https://github.com/jensi17/itue301-exam-24dce042-B</td></tr>
<tr><td>Commit at time of report</td><td>${sha}</td></tr>
<tr><td>Screenshots</td><td>Taken on the author's Windows machine against the locally running application (Chrome, Postman, MongoDB Compass, Windows Terminal).</td></tr>
</table></section>
${pages}
</body></html>`;

const htmlPath = path.join(dir, 'report.html');
fs.writeFileSync(htmlPath, html);
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${OUT_PDF}`, 'file:///' + htmlPath.replace(/\\/g, '/')], { encoding: 'utf8' });
console.log(fs.existsSync(OUT_PDF) ? `PDF written: ${OUT_PDF} (${(fs.statSync(OUT_PDF).size / 1024).toFixed(0)} KB)` : 'PDF failed: ' + r.stderr);
