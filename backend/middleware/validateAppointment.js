const mongoose = require('mongoose');
const { ALLOWED_SLOTS } = require('../models/Appointment');

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid doctorId is required.',
    });
  }

  if (!date) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is required.',
    });
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is invalid.',
    });
  }

  // Normalize both input date and today's local calendar date to midnight UTC
  const normalizedInput = Date.UTC(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate()
  );
  const now = new Date();
  const todayLocalAsUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  if (normalizedInput < todayLocalAsUtc) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}.`,
    });
  }

  if (normalizedInput === todayLocalAsUtc) {
    const [slotHour, slotMinute] = timeSlot.split(':').map(Number);
    const slotTotalMinutes = slotHour * 60 + slotMinute;
    const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
    if (slotTotalMinutes <= currentTotalMinutes) {
      return res.status(400).json({
        success: false,
        message:
          'Selected time slot has already passed for today. Please choose a future date or later slot.',
      });
    }
  }

  const resolvedVisitType = visitType || 'in-person';
  if (!ALLOWED_VISIT_TYPES.includes(resolvedVisitType)) {
    return res.status(400).json({
      success: false,
      message: 'visitType must be either "in-person" or "video".',
    });
  }

  return next();
};

module.exports = validateAppointment;
