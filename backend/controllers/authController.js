const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const bad = (res, message) => res.status(400).json({ success: false, message });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};
    if (!name || !email || !password) return bad(res, 'name, email and password are required');
    if (String(password).length < 6) return bad(res, 'Password must be at least 6 characters');

    const hashed = await bcrypt.hash(String(password), 10);
    // role is always "patient": any role sent by the client is ignored.
    const user = await User.create({ name, email, password: hashed, phone, role: 'patient' });
    res.status(201).json({
      success: true,
      data: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return bad(res, 'email and password are required');

    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
    const ok = user && (await bcrypt.compare(String(password), user.password));
    if (!ok) return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.status(200).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};
