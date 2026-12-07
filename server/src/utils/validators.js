const ApiError = require('./ApiError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const passwordError = (password) =>
  typeof password !== 'string' || password.length < 6 || password.length > 72
    ? 'Password must be 6 to 72 characters.'
    : null;

function validatePassword(password) {
  const msg = passwordError(password);
  if (msg) throw new ApiError(400, 'Validation failed', { password: msg });
}

function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim()))
    throw new ApiError(400, 'Validation failed', { email: 'Enter a valid email.' });
}

function validateRegister({ name, email, password }) {
  const errors = {};
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 30)
    errors.name = 'Name must be 2 to 30 characters.';
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email.';
  if (passwordError(password)) errors.password = passwordError(password);
  if (Object.keys(errors).length) throw new ApiError(400, 'Validation failed', errors);
}

function validateLogin({ email, password }) {
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password)
    throw new ApiError(400, 'Email and password are required.');
}

function validateGuess(game, guess) {
  if (typeof guess !== 'string' || !guess.trim()) throw new ApiError(400, 'Answer is required.');
  if (guess.length > 100) throw new ApiError(400, 'Answer is too long.');
  if (game === 'wordguess' && !/^[a-zA-Z]{5}$/.test(guess.trim()))
    throw new ApiError(400, 'Guess must be exactly 5 letters.');
}

module.exports = { validateRegister, validateLogin, validateGuess, validatePassword, validateEmail };
