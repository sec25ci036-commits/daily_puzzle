const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateRegister, validateLogin, validatePassword, validateEmail } = require('../utils/validators');
const { sendPasswordReset } = require('../utils/mailer');
const { withTransaction } = require('../db');
const { getDayNumber, dayNumberToDate } = require('../utils/dateUtils');
const { effectiveStreak } = require('../utils/streak');
const userModel = require('../models/userModel');
const passwordResetModel = require('../models/passwordResetModel');

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');
const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour

const signToken = (user) => jwt.sign({ id: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

function publicUser(user) {
  const today = dayNumberToDate(getDayNumber());
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    currentStreak: effectiveStreak(user, today),
    longestStreak: user.longest_streak,
    totalSolves: user.total_solves,
    solvedToday: user.last_solved_date === today,
  };
}

const register = asyncHandler(async (req, res) => {
  validateRegister(req.body);
  const email = req.body.email.trim().toLowerCase();
  if (userModel.findByEmail(email)) throw new ApiError(409, 'An account with this email already exists.');
  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const id = userModel.create({ name: req.body.name.trim(), email, passwordHash });
  const user = userModel.findById(id);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

const login = asyncHandler(async (req, res) => {
  validateLogin(req.body);
  const user = userModel.findByEmail(req.body.email.trim().toLowerCase());
  // Same message for unknown email and wrong password
  const ok = user && (await bcrypt.compare(req.body.password, user.password_hash));
  if (!ok) throw new ApiError(401, 'Incorrect email or password.');
  res.json({ token: signToken(user), user: publicUser(user) });
});

const me = asyncHandler(async (req, res) => res.json({ user: publicUser(req.user) }));

// Always answers the same way, so nobody can use this to find out which emails have accounts
const forgotPassword = asyncHandler(async (req, res) => {
  validateEmail(req.body.email);
  const email = req.body.email.trim().toLowerCase();
  const reply = { message: 'If an account exists for that email, a reset link has been sent.' };

  const user = userModel.findByEmail(email);
  if (!user) return res.json(reply);

  const token = crypto.randomBytes(32).toString('hex');
  passwordResetModel.deleteForUser(user.id); // only the newest link works
  passwordResetModel.create({
    userId: user.id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + RESET_TTL_MS).toISOString(),
  });

  try {
    await sendPasswordReset(email, `${config.clientOrigin}/reset-password/${token}`);
  } catch (err) {
    console.error('Could not send reset email:', err.message); // do not reveal this to the caller
  }
  res.json(config.exposeResetToken ? { ...reply, devResetToken: token } : reply);
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const invalid = new ApiError(400, 'This reset link is invalid or has expired. Please request a new one.');
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw invalid;
  validatePassword(password);

  const row = passwordResetModel.findValid(sha256(token), new Date().toISOString());
  if (!row) throw invalid;

  const passwordHash = await bcrypt.hash(password, 10);
  withTransaction(() => {
    userModel.updatePassword(row.user_id, passwordHash);
    passwordResetModel.deleteForUser(row.user_id); // the link cannot be reused
  });
  res.json({ message: 'Password updated. You can log in now.' });
});

module.exports = { register, login, me, forgotPassword, resetPassword, publicUser };
