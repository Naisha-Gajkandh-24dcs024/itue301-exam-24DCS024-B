require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

const doctorsSeed = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'Orthopedics',
    consultationFee: 650,
    isAvailable: true,
  },
  {
    name: 'Dr. Sneha Deshmukh',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    // Seed doctors idempotently by name
    for (const doc of doctorsSeed) {
      await Doctor.findOneAndUpdate(
        { name: doc.name },
        { $set: doc },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`[SEED] Upserted ${doctorsSeed.length} doctors (including 1 unavailable).`);

    // Seed a controlled doctor account directly in MongoDB (never via public register)
    const doctorEmail = 'doctor@medislot.in';
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Aarav Mehta',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log('[SEED] Created doctor account: doctor@medislot.in / Doctor@123');
    } else {
      console.log('[SEED] Doctor account already exists: doctor@medislot.in');
    }

    // Seed a sample patient account for quick testing
    const patientEmail = 'patient@medislot.in';
    const existingPatientUser = await User.findOne({ email: patientEmail });
    if (!existingPatientUser) {
      const hashedPassword = await bcrypt.hash('Patient@123', 10);
      await User.create({
        name: 'Naisha Gajkandh',
        email: patientEmail,
        password: hashedPassword,
        phone: '9123456789',
        role: 'patient',
      });
      console.log('[SEED] Created patient account: patient@medislot.in / Patient@123');
    } else {
      console.log('[SEED] Patient account already exists: patient@medislot.in');
    }

    await mongoose.connection.close();
    console.log('[SEED] Done.');
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Error:', err.message);
    process.exit(1);
  }
};

seedDatabase();
