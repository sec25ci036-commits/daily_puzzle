const puzzles = require('../data/puzzles.json');

const GAMES = ['riddle', 'wordguess', 'sequence', 'emoji', 'scramble'];
const TOTAL_LEVELS = 10;

const GAME_META = {
  riddle: { title: 'Riddle', maxAttempts: 3 },
  wordguess: { title: 'Word Guess', maxAttempts: 6 },
  sequence: { title: 'Number Sequence', maxAttempts: 3 },
  emoji: { title: 'Emoji Decoder', maxAttempts: 3 },
  scramble: { title: 'Scrambled Word', maxAttempts: 3 },
};

// Level N of a game is the Nth puzzle in puzzles.json for that game
function getLevel(game, level) {
  return {
    game,
    level,
    totalLevels: TOTAL_LEVELS,
    maxAttempts: GAME_META[game].maxAttempts,
    title: GAME_META[game].title,
    puzzle: puzzles[game][level - 1], // contains the answer: only revealed after a failed level
  };
}

const isValidLevel = (n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_LEVELS;

// Text shown when the answer is revealed after the last try
function revealText(game, puzzle) {
  if (puzzle.display) return puzzle.display;
  const first = puzzle.answer.split('|')[0];
  return game === 'wordguess' ? first.toUpperCase() : first.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

// Strips the answer before sending to the client
function toPublic(lv) {
  const { id, question, hint, difficulty, actor, actress, director } = lv.puzzle;
  const out = {
    id,
    game: lv.game,
    level: lv.level,
    totalLevels: lv.totalLevels,
    title: lv.title,
    maxAttempts: lv.maxAttempts,
    question,
    difficulty,
    // Word Guess shows its one-line clue for free, so it has no paid hint button
    hasHint: Boolean(hint) && lv.game !== 'wordguess',
  };
  if (lv.game === 'wordguess') {
    out.wordLength = lv.puzzle.answer.length;
    out.clue = hint;
  }
  // Emoji Decoder (Tamil movies) shows the cast and director as clues
  if (lv.game === 'emoji') out.details = { actor, actress, director };
  return out;
}

module.exports = { GAMES, GAME_META, TOTAL_LEVELS, getLevel, isValidLevel, revealText, toPublic };
