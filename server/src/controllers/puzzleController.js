const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { withTransaction } = require('../db');
const { GAMES, GAME_META, TOTAL_LEVELS, getLevel, isValidLevel, revealText, toPublic } = require('../utils/puzzleUtils');
const { getDayNumber, dayNumberToDate } = require('../utils/dateUtils');
const { checkAnswer } = require('../utils/answerChecker');
const { validateGuess } = require('../utils/validators');
const { calculateScore } = require('../utils/scoring');
const { nextStreak, effectiveStreak } = require('../utils/streak');
const { badgesEarnedAt, BADGES } = require('../utils/badges');
const userModel = require('../models/userModel');
const attemptModel = require('../models/attemptModel');
const badgeModel = require('../models/badgeModel');

const todayIST = () => dayNumberToDate(getDayNumber());

const isFinished = (attempt, maxAttempts) => Boolean(attempt) && (attempt.solved === 1 || attempt.attempts_count >= maxAttempts);

// State of one level for one user. When the tries run out, the answer is revealed.
function levelState(attempt, lv) {
  if (!attempt) {
    return { guesses: [], attemptsUsed: 0, solved: false, finished: false, score: 0, hintUsed: false, hint: null, answer: null };
  }
  const solved = Boolean(attempt.solved);
  const finished = isFinished(attempt, lv.maxAttempts);
  return {
    guesses: JSON.parse(attempt.guesses),
    attemptsUsed: attempt.attempts_count,
    solved,
    finished,
    score: attempt.score,
    hintUsed: Boolean(attempt.hint_used),
    hint: attempt.hint_used ? lv.puzzle.hint : null,
    answer: finished && !solved ? revealText(lv.game, lv.puzzle) : null,
  };
}

// Levels unlock in order. A level counts as done once it is solved OR its tries ran out.
function progressFor(game, attempts) {
  const byLevel = new Map(attempts.map((a) => [a.level, a]));
  const maxAttempts = GAME_META[game].maxAttempts;
  let completed = 0;
  while (completed < TOTAL_LEVELS && isFinished(byLevel.get(completed + 1), maxAttempts)) completed++;
  const solved = attempts.filter((a) => a.solved === 1).length;
  return { byLevel, completed, solved, currentLevel: completed < TOTAL_LEVELS ? completed + 1 : null, maxAttempts };
}

function levelOr(game, rawLevel, badStatus) {
  const level = Number(rawLevel);
  if (!GAMES.includes(game)) throw new ApiError(badStatus, `Unknown game. Use one of: ${GAMES.join(', ')}`);
  if (!isValidLevel(level)) throw new ApiError(badStatus, `Level must be a whole number from 1 to ${TOTAL_LEVELS}.`);
  return getLevel(game, level);
}

function assertUnlocked(userId, lv) {
  const { completed } = progressFor(lv.game, attemptModel.listByUserGame(userId, lv.game));
  if (lv.level > completed + 1) {
    throw new ApiError(403, `Finish level ${completed + 1} first to unlock level ${lv.level}.`);
  }
}

// Dashboard: one summary per game
const getGames = asyncHandler(async (req, res) => {
  const all = req.user ? attemptModel.listByUser(req.user.id) : [];
  const games = GAMES.map((game) => {
    const p = progressFor(game, all.filter((a) => a.game === game));
    return {
      game,
      title: GAME_META[game].title,
      totalLevels: TOTAL_LEVELS,
      maxAttempts: GAME_META[game].maxAttempts,
      completed: p.completed,
      solved: p.solved,
      currentLevel: p.currentLevel,
      complete: p.completed === TOTAL_LEVELS,
    };
  });
  res.json({ games, totalSolved: games.reduce((n, g) => n + g.solved, 0) });
});

// Level map for one game
const getLevels = asyncHandler(async (req, res) => {
  const lv = levelOr(req.params.game, 1, 404);
  const p = progressFor(lv.game, req.user ? attemptModel.listByUserGame(req.user.id, lv.game) : []);
  const levels = Array.from({ length: TOTAL_LEVELS }, (_, i) => {
    const n = i + 1;
    const a = p.byLevel.get(n);
    const status = isFinished(a, p.maxAttempts) ? (a.solved ? 'solved' : 'failed') : n === p.completed + 1 ? 'current' : 'locked';
    return { level: n, status, score: a?.score || 0, attemptsUsed: a?.attempts_count || 0 };
  });
  res.json({ game: lv.game, title: lv.title, completed: p.completed, solved: p.solved, currentLevel: p.currentLevel, levels });
});

// One level: the question plus the user's saved guesses (so a reload restores the board)
const getOneLevel = asyncHandler(async (req, res) => {
  const lv = levelOr(req.params.game, req.params.level, 404);
  const body = { puzzle: toPublic(lv) };
  if (req.user) {
    assertUnlocked(req.user.id, lv);
    body.state = levelState(attemptModel.findOne(req.user.id, lv.game, lv.level), lv);
  } else if (lv.level > 1) {
    throw new ApiError(403, 'Log in and finish the earlier levels first.');
  }
  res.json(body);
});

const submit = asyncHandler(async (req, res) => {
  const lv = levelOr(req.body.game, req.body.level, 400);
  const guess = req.body.answer;
  validateGuess(lv.game, guess);

  const result = withTransaction(() => {
    const userId = req.user.id;
    assertUnlocked(userId, lv);
    const today = todayIST();

    let attempt = attemptModel.findOne(userId, lv.game, lv.level);
    if (!attempt) {
      attemptModel.create({ userId, puzzleId: lv.puzzle.id, game: lv.game, level: lv.level, date: today });
      attempt = attemptModel.findOne(userId, lv.game, lv.level);
    }
    const state = levelState(attempt, lv);
    if (state.finished) throw new ApiError(409, 'This level is already finished.');

    const { correct, feedback } = checkAnswer(lv.game, lv.puzzle, guess);
    const attemptsUsed = state.attemptsUsed + 1;
    const guesses = [...state.guesses, { guess: guess.trim(), ...(feedback ? { feedback } : {}), correct }];
    const score = correct
      ? calculateScore({ game: lv.game, attemptsUsed, maxAttempts: lv.maxAttempts, hintUsed: state.hintUsed })
      : 0;

    attemptModel.save(attempt.id, { attemptsCount: attemptsUsed, solved: correct, score, guesses, hintUsed: state.hintUsed, date: today });

    let newBadges = [];
    if (correct) {
      const user = userModel.findById(userId);
      // Solving at least one level a day keeps the daily streak alive. Extra solves on
      // the same day add to total solves but not to the streak.
      const next = nextStreak(
        { currentStreak: user.current_streak, longestStreak: user.longest_streak, lastSolvedDate: user.last_solved_date },
        today
      );
      userModel.updateStreak(userId, { ...next, lastSolvedDate: today });
      newBadges = badgesEarnedAt(next.currentStreak).filter((type) => badgeModel.award(userId, type));
    }

    const finished = correct || attemptsUsed >= lv.maxAttempts;
    return {
      game: lv.game,
      level: lv.level,
      correct,
      feedback: feedback || null,
      attemptsUsed,
      attemptsLeft: lv.maxAttempts - attemptsUsed,
      solved: correct,
      finished,
      score,
      // Out of tries: reveal the answer
      answer: finished && !correct ? revealText(lv.game, lv.puzzle) : null,
      nextLevel: finished && lv.level < TOTAL_LEVELS ? lv.level + 1 : null,
      gameComplete: finished && lv.level === TOTAL_LEVELS,
      newBadges: newBadges.map((t) => BADGES.find((b) => b.type === t)),
    };
  });

  const user = userModel.findById(req.user.id);
  res.json({ ...result, streak: effectiveStreak(user, todayIST()), longestStreak: user.longest_streak, totalSolves: user.total_solves });
});

// Reveals the hint and costs 20 points
const useHint = asyncHandler(async (req, res) => {
  const lv = levelOr(req.body.game, req.body.level, 400);
  if (lv.game === 'wordguess') throw new ApiError(400, 'Word Guess already shows its clue for free.');
  const hint = withTransaction(() => {
    assertUnlocked(req.user.id, lv);
    let attempt = attemptModel.findOne(req.user.id, lv.game, lv.level);
    if (!attempt) {
      attemptModel.create({ userId: req.user.id, puzzleId: lv.puzzle.id, game: lv.game, level: lv.level, date: todayIST() });
      attempt = attemptModel.findOne(req.user.id, lv.game, lv.level);
    }
    const state = levelState(attempt, lv);
    if (state.finished) throw new ApiError(409, 'This level is already finished.');
    attemptModel.save(attempt.id, {
      attemptsCount: state.attemptsUsed, solved: false, score: 0, guesses: state.guesses, hintUsed: true, date: todayIST(),
    });
    return lv.puzzle.hint;
  });
  res.json({ hint, penalty: 20 });
});

module.exports = { getGames, getLevels, getOneLevel, submit, useHint, progressFor };
