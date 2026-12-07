const asyncHandler = require('../utils/asyncHandler');
const attemptModel = require('../models/attemptModel');
const badgeModel = require('../models/badgeModel');
const { BADGES } = require('../utils/badges');
const { getDayNumber, dayNumberToDate } = require('../utils/dateUtils');
const { GAMES, GAME_META, TOTAL_LEVELS } = require('../utils/puzzleUtils');
const { progressFor } = require('./puzzleController');
const { effectiveStreak } = require('../utils/streak');

const getProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  const today = dayNumberToDate(getDayNumber());
  const earned = new Map(badgeModel.list(user.id).map((b) => [b.badge_type, b.earned_at]));
  const solved = attemptModel.solvedRows(user.id);
  const allAttempts = attemptModel.listByUser(user.id);
  // How many levels were solved on each day (drives the heatmap shading)
  const dayCounts = {};
  solved.forEach((s) => { dayCounts[s.date] = (dayCounts[s.date] || 0) + 1; });

  res.json({
    user: { id: user.id, name: user.name, email: user.email, joinedAt: user.created_at },
    stats: {
      currentStreak: effectiveStreak(user, today),
      longestStreak: user.longest_streak,
      totalSolves: user.total_solves,
      totalScore: attemptModel.totalScore(user.id),
      solvedToday: user.last_solved_date === today,
    },
    badges: BADGES.map((b) => ({ ...b, earned: earned.has(b.type), earnedAt: earned.get(b.type) || null })),
    solvedDates: Object.keys(dayCounts),
    dayCounts,
    history: solved.slice(-30).reverse(),
    progress: GAMES.map((game) => {
      const p = progressFor(game, allAttempts.filter((a) => a.game === game));
      return { game, title: GAME_META[game].title, completed: p.completed, solved: p.solved, totalLevels: TOTAL_LEVELS };
    }),
    today,
  });
});

module.exports = { getProfile };
