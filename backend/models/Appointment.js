const mongoose = require('mongoose');

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Medicine name is required'], trim: true },
    dosage: { type: String, required: [true, 'Dosage is required'], trim: true },
    frequency: { type: String, required: [true, 'Frequency is required'], trim: true },
    duration: { type: String, required: [true, 'Duration is required'], trim: true },
    route: { type: String, trim: true, default: '' },
    instructions: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const consultationSchema = new mongoose.Schema(
  {
    consultationSummary: { type: String, trim: true, default: '' },
    symptoms: { type: String, trim: true, default: '' },
    diagnosis: { type: String, trim: true, default: '' },
    clinicalNotes: { type: String, trim: true, default: '' },
    medicines: { type: [medicineSchema], default: [] },
    careInstructions: { type: [String], default: [] },
    precautions: { type: [String], default: [] },
    followUpRecommended: { type: Boolean, default: false },
    followUpDate: { type: Date, default: null },
    followUpInterval: { type: String, trim: true, default: '' },
    followUpInstructions: { type: String, trim: true, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    recordedAt: { type: Date },
    updatedAt: { type: Date },
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required'],
      unique: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required'],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor ID is required'],
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      enum: {
        values: ALLOWED_SLOTS,
        message: 'Invalid time slot selected',
      },
      required: [true, 'Time slot is required'],
    },
    visitType: {
      type: String,
      enum: {
        values: ['in-person', 'video'],
        message: 'Visit type must be in-person or video',
      },
      default: 'in-person',
    },
    fee: {
      type: Number,
      required: [true, 'Fee is required'],
      min: [0, 'Fee cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'],
        message: 'Invalid appointment status',
      },
      default: 'booked',
    },
    completedAt: {
      type: Date,
      default: null,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    consultation: {
      type: consultationSchema,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'appointments',
  }
);

appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] },
    },
  }
);
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.ALLOWED_SLOTS = ALLOWED_SLOTS;
