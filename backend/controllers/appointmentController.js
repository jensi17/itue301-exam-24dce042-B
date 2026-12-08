const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const { STATUS_FLOW } = require('../config/constants');

const fail = (res, code, message) => res.status(code).json({ success: false, message });

// fee = consultationFee, or 80% (rounded to nearest rupee) for video visits.
function computeFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

function generateAppointmentNo() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MS${Date.now()}${rand}`;
}

exports.book = async (req, res, next) => {
  try {
    const { doctorId, timeSlot, parsedDate } = req.body;
    const visitType = req.body.visitType || 'in-person';

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return fail(res, 400, 'Doctor does not exist');
    if (!doctor.isAvailable) return fail(res, 400, 'Doctor is not available');

    const clash = await Appointment.findOne({
      doctorId,
      date: parsedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (clash) return fail(res, 409, 'This time slot is already booked for the selected doctor');

    // Fee is computed on the server; any client-sent fee is ignored.
    let appointment;
    try {
      appointment = await Appointment.create({
      slotKey: `${doctorId}|${parsedDate.toISOString().slice(0, 10)}|${timeSlot}`,
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date: parsedDate,
      timeSlot,
      visitType,
      fee: computeFee(doctor.consultationFee, visitType),
      });
    } catch (err) {
      // Two simultaneous requests passed the findOne check: the unique slotKey index rejects the second.
      if (err.code === 11000 && err.keyPattern && err.keyPattern.slotKey) {
        return fail(res, 409, 'This time slot is already booked for the selected doctor');
      }
      throw err;
    }

    res.status(201).json({ success: true, data: appointment });

    // Fire-and-forget: the response above is already sent.
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date.toISOString().slice(0, 10),
      timeSlot: appointment.timeSlot,
    });
  } catch (err) {
    next(err);
  }
};

exports.myAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, timeSlot: -1 })
      .populate('doctorId', 'name specialization');
    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (err) {
    next(err);
  }
};

// Doctor view: all appointments with doctor + patient details (optionally ?status=booked).
exports.listAll = async (req, res, next) => {
  try {
    const filter = req.query.status ? { status: String(req.query.status) } : {};
    const appointments = await Appointment.find(filter)
      .sort({ date: 1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone');
    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (err) {
    next(err);
  }
};

exports.cancel = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, 'Invalid appointment id');
    const appointment = await Appointment.findById(req.params.id).select('+slotKey');
    if (!appointment) return fail(res, 404, 'Appointment not found');
    if (String(appointment.patientId) !== String(req.user.id)) {
      return fail(res, 403, 'You can only cancel your own appointments');
    }
    if (appointment.status !== 'booked') return fail(res, 400, 'Only booked appointments can be cancelled');

    appointment.status = 'cancelled';
    appointment.slotKey = undefined; // frees the slot for another patient
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
};

// Moves the appointment forward by exactly one step. Backward/skipped moves -> 400.
exports.updateStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, 'Invalid appointment id');
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return fail(res, 404, 'Appointment not found');

    const currentIdx = STATUS_FLOW.indexOf(appointment.status);
    if (currentIdx === -1) return fail(res, 400, `Cannot update a ${appointment.status} appointment`);
    if (currentIdx === STATUS_FLOW.length - 1) return fail(res, 400, 'Appointment is already completed');

    const next_ = STATUS_FLOW[currentIdx + 1];
    // Optional explicit target: must be exactly the next status.
    const requested = req.body && req.body.status;
    if (requested && requested !== next_) {
      return fail(res, 400, `Invalid transition: ${appointment.status} -> ${requested}. Next allowed status is ${next_}`);
    }

    appointment.status = next_;
    await appointment.save();
    await appointment.populate([
      { path: 'doctorId', select: 'name specialization' },
      { path: 'patientId', select: 'name phone' },
    ]);
    res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
};
