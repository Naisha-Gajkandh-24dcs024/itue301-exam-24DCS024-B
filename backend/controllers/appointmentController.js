const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const normalizeToUtcMidnight = (dateInput) => {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

const pushNotification = async (userId, { title, message, type, appointmentId }) => {
  try {
    await User.findByIdAndUpdate(userId, {
      $push: {
        notifications: {
          $each: [{ title, message, type, appointmentId, read: false, createdAt: new Date() }],
          $position: 0,
          $slice: 40,
        },
      },
    });
  } catch (err) {
    console.error('[NOTIFICATION] Failed to store notification:', err.message);
  }
};

const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;
    const normalizedDate = normalizeToUtcMidnight(date);

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is currently unavailable.',
      });
    }

    const existingBooking = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor.',
      });
    }

    // Server-derived fee: 80% rounded to nearest rupee for video visits
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const now = new Date();
    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date: normalizedDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
      statusHistory: [{ status: 'booked', timestamp: now }],
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    await pushNotification(req.user.id, {
      title: 'Appointment Booked',
      message: `Your ${visitType} slot (${appointment.appointmentNo}) with ${doctor.name} at ${timeSlot} is confirmed.`,
      type: 'booking',
      appointmentId: appointment._id,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization consultationFee');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('doctorId', 'name specialization consultationFee')
      .populate('patientId', 'name email phone');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const isOwner = appointment.patientId?._id?.toString() === req.user.id;
    const isDoctor = req.user.role === 'doctor';
    if (!isOwner && !isDoctor) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you are not authorized to view this appointment record.',
      });
    }

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

const getDoctorAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: 1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name phone email');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'.`,
      });
    }

    appointment.status = 'cancelled';
    appointment.statusHistory.push({ status: 'cancelled', timestamp: new Date() });
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    await pushNotification(req.user.id, {
      title: 'Appointment Cancelled',
      message: `Appointment ${appointment.appointmentNo} has been cancelled and the slot is released.`,
      type: 'cancellation',
      appointmentId: appointment._id,
    });

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const nextAllowedStatus = NEXT_STATUS[appointment.status];
    if (!nextAllowedStatus) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance appointment from status '${appointment.status}'.`,
      });
    }

    if (req.body?.status && req.body.status !== nextAllowedStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${req.body.status}'. Next allowed status is '${nextAllowedStatus}'.`,
      });
    }

    const now = new Date();
    appointment.status = nextAllowedStatus;
    appointment.statusHistory.push({ status: nextAllowedStatus, timestamp: now });
    if (nextAllowedStatus === 'completed') {
      appointment.completedAt = now;
    }

    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name phone email');

    await pushNotification(appointment.patientId._id, {
      title: 'Appointment Status Updated',
      message: `Appointment ${appointment.appointmentNo} is now "${nextAllowedStatus}".`,
      type: 'status',
      appointmentId: appointment._id,
    });

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

const saveConsultation = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot record consultation details for a cancelled appointment.',
      });
    }

    const {
      consultationSummary = '',
      symptoms = '',
      diagnosis = '',
      clinicalNotes = '',
      medicines = [],
      careInstructions = [],
      precautions = [],
      followUpRecommended = false,
      followUpDate = null,
      followUpInterval = '',
      followUpInstructions = '',
      markCompleted = false,
    } = req.body || {};

    if (!Array.isArray(medicines)) {
      return res.status(400).json({
        success: false,
        message: 'medicines must be an array.',
      });
    }

    for (let i = 0; i < medicines.length; i += 1) {
      const m = medicines[i] || {};
      if (!m.name?.trim() || !m.dosage?.trim() || !m.frequency?.trim() || !m.duration?.trim()) {
        return res.status(400).json({
          success: false,
          message: `Medicine #${i + 1} must include name, dosage, frequency, and duration.`,
        });
      }
    }

    let parsedFollowUpDate = null;
    if (followUpDate) {
      const d = new Date(followUpDate);
      if (Number.isNaN(d.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Follow-up date is invalid.',
        });
      }
      parsedFollowUpDate = d;
    }

    const now = new Date();
    const cleanCare = Array.isArray(careInstructions)
      ? careInstructions.map((s) => String(s).trim()).filter(Boolean)
      : [];
    const cleanPrecautions = Array.isArray(precautions)
      ? precautions.map((s) => String(s).trim()).filter(Boolean)
      : [];

    appointment.consultation = {
      consultationSummary: String(consultationSummary).trim(),
      symptoms: String(symptoms).trim(),
      diagnosis: String(diagnosis).trim(),
      clinicalNotes: String(clinicalNotes).trim(),
      medicines: medicines.map((m) => ({
        name: String(m.name).trim(),
        dosage: String(m.dosage).trim(),
        frequency: String(m.frequency).trim(),
        duration: String(m.duration).trim(),
        route: String(m.route || '').trim(),
        instructions: String(m.instructions || '').trim(),
        notes: String(m.notes || '').trim(),
      })),
      careInstructions: cleanCare,
      precautions: cleanPrecautions,
      followUpRecommended: Boolean(followUpRecommended),
      followUpDate: parsedFollowUpDate,
      followUpInterval: String(followUpInterval).trim(),
      followUpInstructions: String(followUpInstructions).trim(),
      recordedBy: req.user.id,
      recordedAt: appointment.consultation?.recordedAt || now,
      updatedAt: now,
    };

    if (markCompleted && appointment.status === 'in-consultation') {
      appointment.status = 'completed';
      appointment.completedAt = now;
      appointment.statusHistory.push({ status: 'completed', timestamp: now });
    }

    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name phone email');

    await pushNotification(appointment.patientId._id, {
      title: 'Consultation Record Available',
      message: `Your consultation summary for ${appointment.appointmentNo} is now available in My Health Records.`,
      type: 'consultation',
      appointmentId: appointment._id,
    });

    if (followUpRecommended) {
      await pushNotification(appointment.patientId._id, {
        title: 'Follow-up Recommended',
        message: `Your doctor recommended a follow-up for appointment ${appointment.appointmentNo}.`,
        type: 'followup',
        appointmentId: appointment._id,
      });
    }

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getAppointmentById,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  saveConsultation,
};
