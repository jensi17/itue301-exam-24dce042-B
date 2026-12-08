const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const { cache, DOCTORS_KEY } = require('../config/cache');

exports.listDoctors = async (req, res, next) => {
  try {
    const cached = cache.get(DOCTORS_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, data: cached });
    }
    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_KEY, doctors);
    res.set('X-Cache', 'MISS');
    res.status(200).json({ success: true, data: doctors });
  } catch (err) {
    next(err);
  }
};

// Toggles isAvailable and invalidates the cached list.
exports.toggleAvailability = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor id' });
    }
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    cache.del(DOCTORS_KEY);
    res.status(200).json({ success: true, data: doctor });
  } catch (err) {
    next(err);
  }
};
