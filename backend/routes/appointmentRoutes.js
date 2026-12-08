const express = require('express');
const {
  bookAppointment,
  getMyAppointments,
  getAppointmentById,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  saveConsultation,
} = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

const router = express.Router();

router.post('/', authGuard, authorize('patient'), validateAppointment, bookAppointment);
router.get('/my', authGuard, authorize('patient'), getMyAppointments);
router.get('/doctor', authGuard, authorize('doctor'), getDoctorAppointments);
router.get('/:id', authGuard, getAppointmentById);
router.patch('/:id/cancel', authGuard, cancelAppointment);
router.patch('/:id/status', authGuard, authorize('doctor'), updateAppointmentStatus);
router.put('/:id/consultation', authGuard, authorize('doctor'), saveConsultation);

module.exports = router;
