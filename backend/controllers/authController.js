const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const { sendOTPEmail, generateOTP } = require('../utils/email');

// @desc    Send OTP
exports.sendOTP = async (req, res) => {
  const { email, name } = req.body;
  if (!email || !name) return res.status(400).json({ success: false, message: 'Email and name required' });

  try {
    const existing = await User.findOne({ email, isVerified: true });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered' });

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    // Store OTP temporarily (upsert unverified user)
    await User.findOneAndUpdate(
      { email, isVerified: false },
      { otp, otpExpiry, name },
      { upsert: true, new: true }
    );

    await sendOTPEmail(email, name, otp);
    res.json({ success: true, message: 'OTP sent to your email' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to send OTP', error: err.message });
  }
};

// @desc    Register Resident
exports.registerResident = async (req, res) => {
  const { name, email, password, apartmentId, flatNumber, otp } = req.body;
  try {
    const userRecord = await User.findOne({ email });
    if (!userRecord || userRecord.otp !== otp || new Date() > userRecord.otpExpiry) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }
    userRecord.name = name;
    userRecord.password = password;
    userRecord.role = 'resident';
    userRecord.apartmentId = apartmentId;
    userRecord.flatNumber = flatNumber;
    userRecord.isVerified = true;
    userRecord.otp = undefined;
    userRecord.otpExpiry = undefined;
    await userRecord.save();

    const token = generateToken(userRecord._id, userRecord.role);
    res.status(201).json({ success: true, token, user: { id: userRecord._id, name: userRecord.name, email: userRecord.email, role: userRecord.role, flatNumber: userRecord.flatNumber } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Register Security
exports.registerSecurity = async (req, res) => {
  const { name, email, password, securityId, otp } = req.body;
  try {
    const userRecord = await User.findOne({ email });
    if (!userRecord || userRecord.otp !== otp || new Date() > userRecord.otpExpiry) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }
    userRecord.name = name;
    userRecord.password = password;
    userRecord.role = 'security';
    userRecord.securityId = securityId;
    userRecord.isVerified = true;
    userRecord.otp = undefined;
    userRecord.otpExpiry = undefined;
    await userRecord.save();

    const token = generateToken(userRecord._id, userRecord.role);
    res.status(201).json({ success: true, token, user: { id: userRecord._id, name: userRecord.name, email: userRecord.email, role: userRecord.role } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

  try {
    const user = await User.findOne({ email });
    if (!user || !user.isVerified) return res.status(401).json({ success: false, message: 'Invalid credentials or unverified account' });
    if (!user.isActive) return res.status(401).json({ success: false, message: 'Account disabled. Contact admin.' });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id, user.role);
    res.json({
      success: true, token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, flatNumber: user.flatNumber, apartmentId: user.apartmentId, securityId: user.securityId }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get current user
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id).select('-password -otp');
  res.json({ success: true, user });
};
