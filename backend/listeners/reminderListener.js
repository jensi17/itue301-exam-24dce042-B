const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates sending an SMS reminder (takes 2 seconds). Never throws.
appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} - ${appointmentNo} with ${doctorName} on ${date} at ${timeSlot}`);
    await delay(2000);
    console.log(`[REMINDER] done  ${new Date().toISOString()} - SMS sent for ${appointmentNo}`);
  } catch (err) {
    console.error('[REMINDER] failed:', err.message);
  }
});
