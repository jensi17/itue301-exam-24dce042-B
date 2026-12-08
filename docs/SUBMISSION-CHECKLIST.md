# Submission checklist (Set B – 24DCE042)

Repository: https://github.com/jensi17/itue301-exam-24dce042-B (public)

PDF `24DCE042_SetB_Report.pdf` must contain these screenshots:

| # | Screenshot | How to capture |
|---|-----------|----------------|
| 1 | MyAppointmentsPage with cards, status badges and both filters | Login as patient, open `/my-appointments` |
| 2 | Postman `POST /api/v1/appointments` → 201 | Login first, use the Bearer token |
| 3 | Postman 409 for the same slot | Send the same POST again |
| 4 | Build output with `DoctorPanel-*.js` chunk + Network tab on Slow 3G | `docs/evidence/build-output-lazy.txt`; DevTools → Network → Slow 3G → open `/doctor` as doctor |
| 5 | Postman headers `X-Cache: MISS` then `HIT` | `GET /api/v1/doctors` twice |
| 6 | Console log: POST line before `[REMINDER] done` | `docs/evidence/server-console-reminder.txt` |
| 7 | Compass/Atlas saved Appointment document | database `medislot`, collection `appointments` |

Google Form needs: repository link + final commit SHA + the PDF.
