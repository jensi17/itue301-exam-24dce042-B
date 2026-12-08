require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

const doctors = [
  { name: 'Dr. Anita Sharma', specialization: 'Cardiology', consultationFee: 800, isAvailable: true },
  { name: 'Dr. Rahul Mehta', specialization: 'Dermatology', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Priya Patel', specialization: 'Pediatrics', consultationFee: 600, isAvailable: true },
  { name: 'Dr. Vikram Desai', specialization: 'Orthopedics', consultationFee: 1000, isAvailable: false },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Doctor.deleteMany({});
  await Doctor.insertMany(doctors);

  const users = [
    { name: 'Dr. Doctor Login', email: 'doctor@medislot.com', password: 'doctor123', phone: '9000000001', role: 'doctor' },
    { name: 'Demo Patient', email: 'patient@medislot.com', password: 'patient123', phone: '9000000002', role: 'patient' },
  ];
  for (const u of users) {
    await User.deleteOne({ email: u.email });
    await User.create({ ...u, password: await bcrypt.hash(u.password, 10) });
  }
  console.log('Seeded 4 doctors (1 unavailable) and demo users:');
  console.log('  doctor@medislot.com / doctor123 (role: doctor)');
  console.log('  patient@medislot.com / patient123 (role: patient)');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
