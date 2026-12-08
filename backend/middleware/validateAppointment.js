const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES } = require('../config/constants');
const { parseDateOnly, todayUTC } = require('../utils/dates');

// Validates the POST /appointments body before any database call.
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) errors.push('doctorId must be a valid id');

  const parsed = parseDateOnly(date);
  if (!parsed) errors.push('date must be a valid date (YYYY-MM-DD)');
  else if (parsed < todayUTC()) errors.push('date cannot be in the past');

  if (!TIME_SLOTS.includes(timeSlot)) errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  if (visitType !== undefined && !VISIT_TYPES.includes(visitType)) {
    errors.push(`visitType must be one of: ${VISIT_TYPES.join(', ')}`);
  }

  if (errors.length) return res.status(400).json({ success: false, message: errors[0], errors });
  req.body.parsedDate = parsed;
  next();
}

module.exports = validateAppointment;
