const normalize = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();

/**
 * Wordle feedback with correct duplicate-letter handling:
 * 1. mark greens, 2. for the remaining letters, mark yellow only while
 * unmatched copies of that letter remain in the answer.
 */
function wordleFeedback(guess, answer) {
  const g = guess.toUpperCase().split('');
  const a = answer.toUpperCase().split('');
  const result = Array(g.length).fill('absent');
  const remaining = {};

  for (let i = 0; i < g.length; i++) {
    if (g[i] === a[i]) result[i] = 'correct';
    else remaining[a[i]] = (remaining[a[i]] || 0) + 1;
  }
  for (let i = 0; i < g.length; i++) {
    if (result[i] === 'correct') continue;
    if (remaining[g[i]] > 0) {
      result[i] = 'present';
      remaining[g[i]]--;
    }
  }
  return result;
}

function checkAnswer(game, puzzle, input) {
  if (game === 'wordguess') {
    const feedback = wordleFeedback(input, puzzle.answer);
    return { correct: feedback.every((f) => f === 'correct'), feedback };
  }
  const accepted = puzzle.answer.split('|').map(normalize);
  return { correct: accepted.includes(normalize(input)) };
}

module.exports = { checkAnswer, wordleFeedback, normalize };
