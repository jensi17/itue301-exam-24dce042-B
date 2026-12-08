const { EventEmitter } = require('events');

class AppointmentEvents extends EventEmitter {}

// Single shared instance used across the app.
module.exports = new AppointmentEvents();
