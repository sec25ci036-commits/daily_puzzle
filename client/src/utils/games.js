// One distinct colour per game type. Class names are written out in full so Tailwind keeps them.
export const GAME_STYLES = {
  riddle: { label: 'Riddle', emoji: '🧩', bg: 'bg-sun', tagline: 'Think it through and type the answer.' },
  wordguess: { label: 'Word Guess', emoji: '🔤', bg: 'bg-mint', tagline: 'Find the 5-letter word. Green, yellow, gray.' },
  sequence: { label: 'Number Sequence', emoji: '🔢', bg: 'bg-sky', tagline: 'Spot the pattern and find the next number.' },
  emoji: { label: 'Emoji Decoder', emoji: '🎬', bg: 'bg-rose', tagline: 'Guess the Tamil movie from the emojis.' },
  scramble: { label: 'Scrambled Word', emoji: '🔀', bg: 'bg-grape', tagline: 'Unscramble the letters to find the word.' },
};

export const GAME_LIST = Object.keys(GAME_STYLES);

const SQUARE = { correct: '🟩', present: '🟨', absent: '⬛' };

// Wordle-style result text. Contains no answer, only the pattern.
export function buildShareText({ puzzle, state, streak }) {
  const style = GAME_STYLES[puzzle.game];
  const score = state.solved ? `${state.attemptsUsed}/${puzzle.maxAttempts}` : `X/${puzzle.maxAttempts}`;
  const rows =
    puzzle.game === 'wordguess'
      ? state.guesses.map((g) => g.feedback.map((f) => SQUARE[f]).join(''))
      : [state.guesses.map((g) => (g.correct ? '🟩' : '🟥')).join('')];
  const lines = [`Daily Puzzle ${style.emoji} ${style.label} · Level ${puzzle.level}/${puzzle.totalLevels} · ${score}`, ...rows];
  if (streak > 0) lines.push(`🔥 ${streak}-day streak`);
  return lines.join('\n');
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for non-HTTPS contexts
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}
