const { db } = require('../db');

const findOne = (userId, game, level) =>
  db.prepare('SELECT * FROM attempts WHERE user_id = ? AND game = ? AND level = ?').get(userId, game, level);

const listByUserGame = (userId, game) =>
  db.prepare('SELECT * FROM attempts WHERE user_id = ? AND game = ?').all(userId, game);

const listByUser = (userId) => db.prepare('SELECT * FROM attempts WHERE user_id = ?').all(userId);

const create = ({ userId, puzzleId, game, level, date }) =>
  db.prepare('INSERT INTO attempts (user_id, puzzle_id, game, level, date) VALUES (?, ?, ?, ?, ?)')
    .run(userId, puzzleId, game, level, date);

const save = (id, { attemptsCount, solved, score, guesses, hintUsed, date }) =>
  db.prepare(`UPDATE attempts
              SET attempts_count = ?, solved = ?, score = ?, guesses = ?, hint_used = ?, date = ?
              WHERE id = ?`)
    .run(attemptsCount, solved ? 1 : 0, score, JSON.stringify(guesses), hintUsed ? 1 : 0, date, id);

const solvedRows = (userId) =>
  db.prepare('SELECT date, game, level, score FROM attempts WHERE user_id = ? AND solved = 1 ORDER BY date, id')
    .all(userId);

const totalScore = (userId) =>
  db.prepare('SELECT COALESCE(SUM(score),0) AS s FROM attempts WHERE user_id = ? AND solved = 1')
    .get(userId).s;

module.exports = { findOne, listByUserGame, listByUser, create, save, solvedRows, totalScore };
