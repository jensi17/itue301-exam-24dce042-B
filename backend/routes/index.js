const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const authLimiter = require('../middleware/rateLimiter');
const auth = require('../controllers/authController');
const doctors = require('../controllers/doctorController');
const appts = require('../controllers/appointmentController');

const router = express.Router();

// Auth
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);

// Doctors
router.get('/doctors', doctors.listDoctors);
router.patch('/doctors/:id', authGuard, authorize('doctor'), doctors.toggleAvailability);

// Appointments
router.post('/appointments', authGuard, authorize('patient'), validateAppointment, appts.book);
router.get('/appointments', authGuard, authorize('doctor'), appts.listAll);
router.get('/appointments/my', authGuard, authorize('patient'), appts.myAppointments);
router.patch('/appointments/:id/cancel', authGuard, appts.cancel);
router.patch('/appointments/:id/status', authGuard, authorize('doctor'), appts.updateStatus);

module.exports = router;
