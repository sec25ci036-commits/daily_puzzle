const { db } = require('../db');

const list = (userId) =>
  db.prepare('SELECT badge_type, earned_at FROM badges WHERE user_id = ?').all(userId);

// Returns true only if the badge was newly awarded
const award = (userId, type) =>
  db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_type) VALUES (?, ?)').run(userId, type).changes > 0;

module.exports = { list, award };
