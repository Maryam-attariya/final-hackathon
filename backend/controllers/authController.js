const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ensureWallet } = require('../utils/wallet');
const { ROLES } = require('../config/constants');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const safeEqual = (a = '', b = '') => {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, area, role = ROLES.CUSTOMER, inviteCode } = req.body;
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    throw new ApiError(400, 'name, email and password are required');
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Invalid email');
  if (password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters');
  if (!Object.values(ROLES).includes(role)) throw new ApiError(400, 'Invalid role');

  // Admin sign-up is only possible with the invite code from the server environment.
  if (role === ROLES.ADMIN) {
    if (!process.env.ADMIN_INVITE_CODE || !safeEqual(inviteCode, process.env.ADMIN_INVITE_CODE)) {
      throw new ApiError(403, 'A valid admin invite code is required');
    }
  }

  if (await User.findOne({ email: email.toLowerCase() })) throw new ApiError(409, 'Email already registered');

  const user = await User.create({ name, email, password, phone, area, role });
  await ensureWallet(user._id, Number(process.env.WELCOME_BALANCE) || 0);
  res.status(201).json({ success: true, token: signToken(user), user });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') throw new ApiError(400, 'Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Account disabled');
  res.json({ success: true, token: signToken(user), user });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
