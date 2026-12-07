require('dotenv').config();

const smtpHost = process.env.SMTP_HOST || '';
const isProduction = process.env.NODE_ENV === 'production';

const config = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  dbPath: process.env.DB_PATH || './data.sqlite',
  isProduction,
  smtp: {
    host: smtpHost,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'Daily Puzzle <no-reply@dailypuzzle.local>',
  },
  // With no SMTP server and not in production, the API returns the reset token
  // so the flow can be tried locally. Never enabled in production.
  exposeResetToken: !smtpHost && !isProduction,
};

module.exports = config;
