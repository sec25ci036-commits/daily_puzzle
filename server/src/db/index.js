// Built-in SQLite (Node 22.5+, including Node 26): nothing to compile or install
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const config = require('../config');

const db = new DatabaseSync(path.resolve(process.cwd(), config.dbPath));
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

const ATTEMPTS_DDL = `
CREATE TABLE attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  puzzle_id TEXT NOT NULL,
  game TEXT NOT NULL,
  level INTEGER NOT NULL,               -- 1 to 10 within each game
  date TEXT NOT NULL,                   -- IST date of the last activity (the solve date once solved)
  attempts_count INTEGER NOT NULL DEFAULT 0,
  solved INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  guesses TEXT NOT NULL DEFAULT '[]',   -- JSON, lets a reload restore the board
  hint_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, game, level)         -- one record per user, per game, per level
)`;

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_solved_date TEXT,
  total_solves INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS badges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, badge_type)
);

-- Only a SHA-256 hash of the reset token is stored, never the token itself
CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);
// Create the attempts table, or upgrade an older (daily puzzle) version of it.
// Old rows keep their data: the level is taken from the puzzle id (riddle-3 -> level 3).
const attemptCols = db.prepare('PRAGMA table_info(attempts)').all();
if (attemptCols.length === 0) {
  db.exec(ATTEMPTS_DDL);
} else if (!attemptCols.some((c) => c.name === 'level')) {
  db.exec('BEGIN');
  db.exec('ALTER TABLE attempts RENAME TO attempts_old');
  db.exec(ATTEMPTS_DDL);
  db.exec(`INSERT OR IGNORE INTO attempts
             (id, user_id, puzzle_id, game, level, date, attempts_count, solved, score, guesses, hint_used, created_at)
           SELECT id, user_id, puzzle_id, game,
                  CAST(substr(puzzle_id, instr(puzzle_id, '-') + 1) AS INTEGER),
                  date, attempts_count, solved, score, guesses, hint_used, created_at
           FROM attempts_old ORDER BY id`);
  db.exec('DROP TABLE attempts_old');
  db.exec('COMMIT');
}
db.exec('CREATE INDEX IF NOT EXISTS idx_attempts_user_game ON attempts(user_id, game)');

// Wrap multi-statement work so it is atomic. Postgres swap: use BEGIN/COMMIT.
function withTransaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { db, withTransaction };
