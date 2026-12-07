const nodemailer = require('nodemailer');
const config = require('../config');

const transporter = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

async function sendPasswordReset(to, link) {
  if (!transporter) {
    // No SMTP configured: print the link so it can be used during development
    console.log(`\n[password reset] ${to}\n${link}\n`);
    return;
  }
  await transporter.sendMail({
    from: config.smtp.from,
    to,
    subject: 'Reset your Daily Puzzle password',
    text: `Use this link to choose a new password. It expires in 1 hour.\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
    html: `<p>Use this link to choose a new password. It expires in 1 hour.</p><p><a href="${link}">${link}</a></p><p>If you did not ask for this, ignore this email.</p>`,
  });
}

module.exports = { sendPasswordReset };
