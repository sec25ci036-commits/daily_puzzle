const jwt = require('jsonwebtoken');
const config = require('../config');
const ApiError = require('../utils/ApiError');
const userModel = require('../models/userModel');

function readUser(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    return userModel.findById(payload.id) || null;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const user = readUser(req);
  if (!user) return next(new ApiError(401, 'Please log in.'));
  req.user = user;
  next();
}

// Attaches req.user if a valid token is present, but never blocks
function optionalAuth(req, res, next) {
  req.user = readUser(req) || undefined;
  next();
}

module.exports = { requireAuth, optionalAuth };
