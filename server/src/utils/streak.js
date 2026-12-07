const { dateToDayNumber } = require('./dateUtils');

/**
 * Pure streak calculation.
 * - already solved today -> no change
 * - solved yesterday      -> +1
 * - anything else         -> reset to 1
 */
function nextStreak({ currentStreak, longestStreak, lastSolvedDate }, today) {
  if (lastSolvedDate === today) return { currentStreak, longestStreak, changed: false };
  const gap = lastSolvedDate ? dateToDayNumber(today) - dateToDayNumber(lastSolvedDate) : Infinity;
  const current = gap === 1 ? currentStreak + 1 : 1;
  return { currentStreak: current, longestStreak: Math.max(longestStreak, current), changed: true };
}

// A streak is only "live" if the user solved today or yesterday
function effectiveStreak(user, today) {
  if (!user.last_solved_date) return 0;
  const gap = dateToDayNumber(today) - dateToDayNumber(user.last_solved_date);
  return gap <= 1 ? user.current_streak : 0;
}

module.exports = { nextStreak, effectiveStreak };
