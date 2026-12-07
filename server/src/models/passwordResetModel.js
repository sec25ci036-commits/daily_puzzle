const { db } = require('../db');

const create = ({ userId, tokenHash, expiresAt }) =>
  db.prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
    .run(userId, tokenHash, expiresAt);

const findValid = (tokenHash, nowIso) =>
  db.prepare('SELECT * FROM password_resets WHERE token_hash = ? AND used = 0 AND expires_at > ?')
    .get(tokenHash, nowIso);

const deleteForUser = (userId) => db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(userId);

module.exports = { create, findValid, deleteForUser };
