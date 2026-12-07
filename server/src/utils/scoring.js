const BASE = 100;

// Faster solves earn more. Each hint costs 20 points. Floor of 10.
function calculateScore({ game, attemptsUsed, maxAttempts, hintUsed }) {
  const perAttemptPenalty = Math.floor(60 / (maxAttempts - 1));
  const score = BASE - (attemptsUsed - 1) * perAttemptPenalty - (hintUsed ? 20 : 0);
  return Math.max(10, score);
}

module.exports = { calculateScore };
