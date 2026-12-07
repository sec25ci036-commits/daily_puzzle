const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const userModel = require('../models/userModel');
const { getDayNumber, dayNumberToDate } = require('../utils/dateUtils');

const TYPES = ['current', 'longest', 'total'];

const getLeaderboard = asyncHandler(async (req, res) => {
  const type = req.query.type || 'current';
  if (!TYPES.includes(type)) throw new ApiError(400, `type must be one of: ${TYPES.join(', ')}`);
  const day = getDayNumber();
  const rows = userModel.leaderboard(type, dayNumberToDate(day - 1));
  const field = { current: 'live_streak', longest: 'longest_streak', total: 'total_solves' }[type];
  res.json({
    type,
    entries: rows.map((r, i) => ({
      rank: i + 1,
      userId: r.id,
      name: r.name,
      value: r[field],
      currentStreak: r.live_streak,
      longestStreak: r.longest_streak,
      totalSolves: r.total_solves,
    })),
  });
});

module.exports = { getLeaderboard };
