const { db } = require('../db');

const create = ({ name, email, passwordHash }) =>
  db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name, email, passwordHash).lastInsertRowid;

const findByEmail = (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(email);
const findById = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id);

const updateStreak = (id, { currentStreak, longestStreak, lastSolvedDate }) =>
  db.prepare(`UPDATE users
              SET current_streak = ?, longest_streak = ?, last_solved_date = ?, total_solves = total_solves + 1
              WHERE id = ?`)
    .run(currentStreak, longestStreak, lastSolvedDate, id);

const updatePassword = (id, passwordHash) =>
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, id);

// Whitelisted ORDER BY columns (never interpolate user input)
const ORDER = {
  current: 'live_streak DESC, longest_streak DESC, total_solves DESC',
  longest: 'longest_streak DESC, total_solves DESC',
  total: 'total_solves DESC, longest_streak DESC',
};

// live_streak is 0 if the user missed yesterday and today
function leaderboard(type, yesterday, limit = 50) {
  return db.prepare(`
    SELECT id, name, longest_streak, total_solves,
           CASE WHEN last_solved_date >= ? THEN current_streak ELSE 0 END AS live_streak
    FROM users
    WHERE total_solves > 0
    ORDER BY ${ORDER[type]}, name ASC
    LIMIT ?`).all(yesterday, limit);
}

module.exports = { create, findByEmail, findById, updateStreak, updatePassword, leaderboard };
