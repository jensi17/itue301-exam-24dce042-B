const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, STATUSES } = require('../config/constants');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: [true, 'Date is required'] },
    timeSlot: { type: String, enum: TIME_SLOTS, required: [true, 'Time slot is required'] },
    visitType: { type: String, enum: VISIT_TYPES, default: 'in-person' },
    fee: { type: Number, min: 0 },
    status: { type: String, enum: STATUSES, default: 'booked' },
    // doctor|date|slot while the booking is active; removed on cancel. The sparse unique index
    // makes the database itself reject a concurrent double booking (race-condition safe).
    slotKey: { type: String, unique: true, sparse: true, select: false },
  },
  { timestamps: true }
);

// Fast slot-clash lookups and "my appointments" listing.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
