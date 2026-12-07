// Run: npm test   (uses a temporary database, never touches data.sqlite)
const assert = require('assert');
const fs = require('fs');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const DB_FILE = './test-tmp.sqlite';
const cleanup = () => ['', '-wal', '-shm'].forEach((x) => fs.rmSync(DB_FILE + x, { force: true }));
cleanup();
process.env.DB_PATH = DB_FILE;
process.env.JWT_SECRET = 'test-secret';
delete process.env.NODE_ENV;
delete process.env.SMTP_HOST;

// Pre-create an OLD-style database (one attempt per user per day) to test the upgrade
{
  const old = new DatabaseSync(DB_FILE);
  old.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL, current_streak INTEGER NOT NULL DEFAULT 0, longest_streak INTEGER NOT NULL DEFAULT 0,
      last_solved_date TEXT, total_solves INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));
    CREATE TABLE attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      puzzle_id TEXT NOT NULL, game TEXT NOT NULL, date TEXT NOT NULL, attempts_count INTEGER NOT NULL DEFAULT 0,
      solved INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0, guesses TEXT NOT NULL DEFAULT '[]',
      hint_used INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (user_id, date));
    INSERT INTO users (name, email, password_hash) VALUES ('Old', 'old@test.com', 'x');
    INSERT INTO attempts (user_id, puzzle_id, game, date, solved, score) VALUES (1, 'riddle-1', 'riddle', '2020-01-01', 1, 90);
    INSERT INTO attempts (user_id, puzzle_id, game, date, solved, score) VALUES (1, 'emoji-3', 'emoji', '2020-01-02', 1, 70);
    INSERT INTO attempts (user_id, puzzle_id, game, date, solved, score) VALUES (1, 'riddle-1', 'riddle', '2020-01-11', 1, 60);
  `);
  old.close();
}

const { wordleFeedback, checkAnswer } = require('../src/utils/answerChecker');
const { nextStreak } = require('../src/utils/streak');
const { getDayNumber } = require('../src/utils/dateUtils');
const { GAMES, TOTAL_LEVELS, getLevel, revealText } = require('../src/utils/puzzleUtils');
const puzzles = require('../src/data/puzzles.json');

(async () => {
  // --- Pure logic ---
  assert.deepStrictEqual(wordleFeedback('SPEED', 'ABIDE'), ['absent', 'absent', 'present', 'absent', 'present']);
  assert.deepStrictEqual(wordleFeedback('LLAMA', 'HELLO'), ['present', 'present', 'absent', 'absent', 'absent']);
  assert.deepStrictEqual(wordleFeedback('PLANT', 'PLANT'), Array(5).fill('correct'));
  assert.ok(checkAnswer('riddle', puzzles.riddle[1], '  A Clock! ').correct);

  const base = { currentStreak: 5, longestStreak: 9 };
  assert.strictEqual(nextStreak({ ...base, lastSolvedDate: '2026-01-09' }, '2026-01-10').currentStreak, 6);
  assert.strictEqual(nextStreak({ ...base, lastSolvedDate: '2026-01-08' }, '2026-01-10').currentStreak, 1);
  assert.strictEqual(nextStreak({ ...base, lastSolvedDate: '2026-01-10' }, '2026-01-10').changed, false);
  assert.strictEqual(nextStreak({ currentStreak: 9, longestStreak: 9, lastSolvedDate: '2026-01-09' }, '2026-01-10').longestStreak, 10);

  const a = getDayNumber(Date.UTC(2026, 0, 10, 18, 29, 59));
  const b = getDayNumber(Date.UTC(2026, 0, 10, 18, 30, 0));
  assert.strictEqual(b, a + 1); // IST midnight rollover

  // 5 games x 10 levels, each level is a different puzzle
  assert.strictEqual(TOTAL_LEVELS, 10);
  for (const g of GAMES) {
    const ids = new Set();
    for (let l = 1; l <= 10; l++) ids.add(getLevel(g, l).puzzle.id);
    assert.strictEqual(ids.size, 10, `${g} should have 10 distinct levels`);
  }
  assert.strictEqual(revealText('riddle', puzzles.riddle[8]), 'The letter M');
  assert.strictEqual(revealText('wordguess', puzzles.wordguess[3]), 'GHOST');
  assert.strictEqual(revealText('emoji', puzzles.emoji[8]), 'Soorarai Pottru');
  console.log('unit checks passed');

  // --- Database upgrade: old daily rows become levels ---
  const { db } = require('../src/db');
  const rows = db.prepare('SELECT game, level, score FROM attempts WHERE user_id = 1 ORDER BY id').all();
  assert.strictEqual(rows.length, 2);                                   // duplicate riddle-1 collapsed
  assert.deepStrictEqual(rows.map((r) => `${r.game}:${r.level}`), ['riddle:1', 'emoji:3']);
  assert.strictEqual(rows[0].score, 90);                                // original data kept
  const add = (game, level) =>
    db.prepare("INSERT INTO attempts (user_id, puzzle_id, game, level, date) VALUES (1, 'x', ?, ?, '2020-02-01')").run(game, level);
  add('riddle', 2);
  assert.throws(() => add('riddle', 2));                                // one record per game per level
  console.log('db upgrade passed');

  // --- HTTP flow ---
  const app = require('../src/app');
  const passwordResetModel = require('../src/models/passwordResetModel');
  const userModel = require('../src/models/userModel');
  const server = app.listen(0);
  const base_url = `http://localhost:${server.address().port}/api`;
  const call = async (path, { method = 'GET', body, token } = {}) => {
    const res = await fetch(base_url + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json() };
  };
  const login = (email, password) => call('/auth/login', { method: 'POST', body: { email, password } });
  const submit = (token, game, level, answer) => call('/puzzle/submit', { method: 'POST', token, body: { game, level, answer } });
  const answerOf = (game, level) => getLevel(game, level).puzzle.answer.split('|')[0];

  try {
    // Auth
    assert.strictEqual((await call('/auth/register', { method: 'POST', body: { name: 'A', email: 'bad', password: '1' } })).status, 400);
    assert.strictEqual((await call('/auth/register', { method: 'POST', body: { name: 'Asha', email: 'Asha@Test.com', password: 'secret1' } })).status, 201);
    assert.strictEqual((await call('/auth/register', { method: 'POST', body: { name: 'Asha', email: 'asha@test.com', password: 'secret1' } })).status, 409);
    assert.strictEqual((await login('asha@test.com', 'wrong')).status, 401);
    const token = (await login('asha@test.com', 'secret1')).data.token;
    assert.strictEqual((await call('/auth/me')).status, 401);

    // Dashboard and level map, anonymous
    const anon = await call('/puzzle/games');
    assert.strictEqual(anon.data.games.length, 5);
    assert.ok(anon.data.games.every((g) => g.completed === 0 && g.currentLevel === 1 && g.totalLevels === 10));
    const map0 = await call('/puzzle/riddle/levels');
    assert.deepStrictEqual(map0.data.levels.map((l) => l.status), ['current', ...Array(9).fill('locked')]);
    assert.strictEqual((await call('/puzzle/riddle/levels/1')).status, 200);
    assert.strictEqual((await call('/puzzle/riddle/levels/2')).status, 403);
    assert.strictEqual((await call('/puzzle/nope/levels')).status, 404);
    assert.strictEqual((await call('/puzzle/riddle/levels/11', { token })).status, 404);

    // The answer is never in a level that is still being played
    const l1 = await call('/puzzle/riddle/levels/1', { token });
    assert.ok(!('answer' in l1.data.puzzle) && l1.data.state.answer === null);
    assert.ok(!JSON.stringify(l1.data).toLowerCase().includes('keyboard'));

    // Levels unlock in order
    assert.strictEqual((await submit(token, 'riddle', 2, 'x')).status, 403);
    assert.strictEqual((await call('/puzzle/riddle/levels/2', { token })).status, 403);

    // Riddle level 1: three wrong tries reveal the answer, then level 2 unlocks
    assert.strictEqual((await submit(token, 'riddle', 1, 'nope one')).data.answer, null);
    const second = await submit(token, 'riddle', 1, 'nope two');
    assert.strictEqual(second.data.attemptsLeft, 1);
    assert.strictEqual(second.data.finished, false);
    assert.ok(!JSON.stringify(second.data).toLowerCase().includes('keyboard'));
    const third = await submit(token, 'riddle', 1, 'nope three');
    assert.strictEqual(third.data.finished, true);
    assert.strictEqual(third.data.solved, false);
    assert.strictEqual(third.data.answer, 'Keyboard');                  // revealed after the 3rd try
    assert.strictEqual(third.data.nextLevel, 2);
    assert.strictEqual(third.data.streak, 0);                           // failing earns no streak
    assert.strictEqual((await submit(token, 'riddle', 1, 'again')).status, 409);
    const reloaded = await call('/puzzle/riddle/levels/1', { token });
    assert.strictEqual(reloaded.data.state.answer, 'Keyboard');         // still revealed after a reload
    const map1 = await call('/puzzle/riddle/levels', { token });
    assert.deepStrictEqual(map1.data.levels.slice(0, 3).map((l) => l.status), ['failed', 'current', 'locked']);

    // Level 2: hint, one miss, then solve (3 tries -> 30 points per extra try, hint -20)
    assert.strictEqual((await call('/puzzle/hint', { method: 'POST', token, body: { game: 'riddle', level: 3 } })).status, 403);
    assert.strictEqual((await call('/puzzle/hint', { method: 'POST', token, body: { game: 'riddle', level: 2 } })).status, 200);
    assert.strictEqual((await submit(token, 'riddle', 2, 'wrong')).data.correct, false);
    assert.strictEqual((await submit(token, 'riddle', 2)).status, 400);                    // answer missing
    assert.strictEqual((await call('/puzzle/submit', { method: 'POST', token, body: { game: 'riddle', answer: 'x' } })).status, 400); // level missing
    const win = await submit(token, 'riddle', 2, answerOf('riddle', 2));
    assert.strictEqual(win.data.solved, true);
    assert.strictEqual(win.data.answer, null);
    assert.strictEqual(win.data.score, 100 - 30 - 20);
    assert.strictEqual(win.data.streak, 1);

    // Word Guess: server feedback, 6 tries, free clue, no paid hint
    const wg = await call('/puzzle/wordguess/levels/1', { token });
    assert.strictEqual(wg.data.puzzle.wordLength, 5);
    assert.strictEqual(wg.data.puzzle.maxAttempts, 6);
    assert.ok(wg.data.puzzle.clue.length > 10);
    assert.strictEqual(wg.data.puzzle.hasHint, false);
    assert.strictEqual((await call('/puzzle/hint', { method: 'POST', token, body: { game: 'wordguess', level: 1 } })).status, 400);
    assert.deepStrictEqual((await submit(token, 'wordguess', 1, 'zzzzz')).data.feedback, Array(5).fill('absent'));
    assert.strictEqual((await submit(token, 'wordguess', 1, 'abc')).status, 400);
    const wgWin = await submit(token, 'wordguess', 1, answerOf('wordguess', 1));
    assert.strictEqual(wgWin.data.score, 100 - 12);
    assert.strictEqual(wgWin.data.streak, 1);                           // same day: streak does not grow

    // Emoji Decoder: Tamil movies with actor, actress and director
    puzzles.emoji.forEach((m) => ['actor', 'actress', 'director'].forEach((k) => assert.ok(m[k], `${m.id} missing ${k}`)));
    const emoji = await call('/puzzle/emoji/levels/1', { token });
    assert.ok(emoji.data.puzzle.details.actor && emoji.data.puzzle.details.actress && emoji.data.puzzle.details.director);

    // Play all remaining riddle levels to the end
    let last;
    for (let l = 3; l <= 10; l++) last = await submit(token, 'riddle', l, answerOf('riddle', l));
    assert.strictEqual(last.data.gameComplete, true);
    assert.strictEqual(last.data.nextLevel, null);
    const dash = await call('/puzzle/games', { token });
    const riddleRow = dash.data.games.find((g) => g.game === 'riddle');
    assert.deepStrictEqual([riddleRow.completed, riddleRow.solved, riddleRow.currentLevel, riddleRow.complete], [10, 9, null, true]);
    assert.strictEqual(dash.data.games.find((g) => g.game === 'wordguess').currentLevel, 2);

    // Totals: 9 riddles + 1 word guess solved, streak still 1 (all on the same day)
    const me = (await call('/auth/me', { token })).data.user;
    assert.strictEqual(me.totalSolves, 10);
    assert.strictEqual(me.currentStreak, 1);

    for (const [type, expected] of [['current', 1], ['longest', 1], ['total', 10]]) {
      const lb = await call(`/leaderboard?type=${type}`);
      assert.strictEqual(lb.data.entries[0].name, 'Asha');
      assert.strictEqual(lb.data.entries[0].value, expected, type);
    }
    assert.strictEqual((await call('/leaderboard?type=nope')).status, 400);

    const profile = await call('/profile', { token });
    assert.strictEqual(profile.data.stats.totalSolves, 10);
    assert.strictEqual(profile.data.dayCounts[profile.data.today], 10);
    assert.strictEqual(profile.data.badges.length, 3);
    assert.strictEqual(profile.data.progress.find((p) => p.game === 'riddle').completed, 10);
    assert.strictEqual(profile.data.history[0].level !== undefined, true);
    console.log('level flow passed');

    // --- Forgot / reset password ---
    assert.strictEqual((await call('/auth/forgot-password', { method: 'POST', body: { email: 'nope' } })).status, 400);
    const unknown = await call('/auth/forgot-password', { method: 'POST', body: { email: 'ghost@test.com' } });
    assert.strictEqual(unknown.status, 200);
    assert.ok(!('devResetToken' in unknown.data)); // no hint whether the account exists

    const f1 = await call('/auth/forgot-password', { method: 'POST', body: { email: 'ASHA@test.com' } });
    assert.strictEqual(f1.data.message, unknown.data.message); // same message either way
    const t1 = f1.data.devResetToken;
    assert.match(t1, /^[a-f0-9]{64}$/);
    const f2 = await call('/auth/forgot-password', { method: 'POST', body: { email: 'asha@test.com' } });
    const t2 = f2.data.devResetToken;

    const reset = (t, p) => call('/auth/reset-password', { method: 'POST', body: { token: t, password: p } });
    assert.strictEqual((await reset(t1, 'newpass1')).status, 400);   // older link replaced by newer one
    assert.strictEqual((await reset('garbage', 'newpass1')).status, 400);
    assert.strictEqual((await reset(t2, '123')).status, 400);        // too short
    assert.strictEqual((await reset(t2, 'newpass1')).status, 200);
    assert.strictEqual((await reset(t2, 'another1')).status, 400);   // single use
    assert.strictEqual((await login('asha@test.com', 'secret1')).status, 401);
    assert.strictEqual((await login('asha@test.com', 'newpass1')).status, 200);

    const expired = crypto.randomBytes(32).toString('hex');
    passwordResetModel.create({
      userId: userModel.findByEmail('asha@test.com').id,
      tokenHash: crypto.createHash('sha256').update(expired).digest('hex'),
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    });
    assert.strictEqual((await reset(expired, 'newpass2')).status, 400);
    console.log('password reset passed');
  } finally {
    server.close();
    db.close();
    cleanup();
  }
  console.log('ALL TESTS PASSED');
})().catch((e) => { console.error(e); cleanup(); process.exit(1); });
