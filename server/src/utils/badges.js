const BADGES = [
  { type: 'streak_7', days: 7, label: '7-Day Streak', emoji: '🔥' },
  { type: 'streak_30', days: 30, label: '30-Day Streak', emoji: '⚡' },
  { type: 'streak_100', days: 100, label: '100-Day Streak', emoji: '👑' },
];

// Badges unlocked by reaching this streak length (based on the longest streak)
const badgesEarnedAt = (streak) => BADGES.filter((b) => streak >= b.days).map((b) => b.type);

module.exports = { BADGES, badgesEarnedAt };
