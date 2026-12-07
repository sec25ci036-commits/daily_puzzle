import { useCallback, useEffect, useRef, useState } from 'react';
import HowToPlay from './HowToPlay.jsx';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const TILE_COLOR = { correct: '#6BCB77', present: '#FFD93D', absent: '#C9C5BA' };
const KEY_COLOR = { correct: 'bg-mint', present: 'bg-sun', absent: 'bg-miss' };
const RANK = { absent: 1, present: 2, correct: 3 };

export default function WordGuess({ puzzle, state, onSubmit, disabled }) {
  const length = puzzle.wordLength || 5;
  const [current, setCurrent] = useState('');
  const [error, setError] = useState('');
  const [shakeRow, setShakeRow] = useState(false);
  // Rows that existed at load time are drawn flat; only new rows flip
  const animateFrom = useRef(state.guesses.length);

  const fail = (msg) => {
    setError(msg);
    setShakeRow(true);
    setTimeout(() => setShakeRow(false), 400);
  };

  const submit = useCallback(async () => {
    if (current.length !== length) return fail(`Guess needs ${length} letters.`);
    setError('');
    const err = await onSubmit(current);
    if (err) fail(err);
    else setCurrent('');
  }, [current, length, onSubmit]);

  const press = useCallback((key) => {
    if (disabled) return;
    if (key === 'ENTER') submit();
    else if (key === 'BACK') setCurrent((c) => c.slice(0, -1));
    else if (/^[A-Z]$/.test(key)) setCurrent((c) => (c.length < length ? c + key : c));
  }, [disabled, length, submit]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') { e.preventDefault(); press('ENTER'); }
      else if (e.key === 'Backspace') press('BACK');
      else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  // Best known status per letter, for the on-screen keyboard
  const keyStatus = {};
  state.guesses.forEach((g) =>
    g.guess.toUpperCase().split('').forEach((ch, i) => {
      const s = g.feedback[i];
      if (!keyStatus[ch] || RANK[s] > RANK[keyStatus[ch]]) keyStatus[ch] = s;
    })
  );

  const rows = Array.from({ length: puzzle.maxAttempts }, (_, r) => {
    if (r < state.guesses.length) return { kind: 'done', guess: state.guesses[r], r };
    if (r === state.guesses.length && !disabled) return { kind: 'active', r };
    return { kind: 'empty', r };
  });

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="w-full">
        <HowToPlay defaultOpen={state.guesses.length === 0} />
      </div>

      {puzzle.clue && (
        <p className="w-full border-3 border-ink bg-sun px-3 py-2 font-bold shadow-hard-sm">
          💡 Clue: {puzzle.clue}
        </p>
      )}

      <div role="grid" aria-label="Word guess board" className="flex flex-col gap-2">
        {rows.map((row) => (
          <div
            key={row.r}
            role="row"
            className={`flex gap-2 ${row.kind === 'active' && shakeRow ? 'shake' : ''}`}
          >
            {Array.from({ length }, (_, i) => {
              if (row.kind === 'done') {
                const letter = row.guess.guess[i].toUpperCase();
                const animate = row.r >= animateFrom.current;
                return (
                  <div
                    key={i}
                    role="gridcell"
                    aria-label={`${letter}, ${row.guess.feedback[i]}`}
                    className={`flex h-12 w-12 items-center justify-center border-3 border-ink text-2xl font-bold sm:h-14 sm:w-14 ${animate ? 'tile-flip' : ''}`}
                    style={{ '--flip-to': TILE_COLOR[row.guess.feedback[i]], '--i': i, backgroundColor: TILE_COLOR[row.guess.feedback[i]] }}
                  >
                    {letter}
                  </div>
                );
              }
              const letter = row.kind === 'active' ? current[i] : '';
              return (
                <div
                  key={i}
                  role="gridcell"
                  className={`flex h-12 w-12 items-center justify-center border-3 border-ink bg-white text-2xl font-bold sm:h-14 sm:w-14 ${letter ? 'tile-pop shadow-hard-sm' : ''}`}
                >
                  {letter}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <p className="min-h-6 font-bold text-ink" role="alert">{error}</p>

      <div className="flex w-full flex-col items-center gap-1.5" aria-label="Keyboard">
        {ROWS.map((row, idx) => (
          <div key={row} className="flex w-full justify-center gap-1">
            {idx === 2 && (
              <button className="nb-btn nb-btn-sm flex-[1.6] !px-1 bg-white" onClick={() => press('ENTER')} disabled={disabled}>Enter</button>
            )}
            {row.split('').map((k) => (
              <button
                key={k}
                onClick={() => press(k)}
                disabled={disabled}
                className={`nb-btn nb-btn-sm min-w-0 flex-1 !px-0 ${KEY_COLOR[keyStatus[k]] || 'bg-white'}`}
              >
                {k}
              </button>
            ))}
            {idx === 2 && (
              <button className="nb-btn nb-btn-sm flex-[1.6] !px-1 bg-white" onClick={() => press('BACK')} disabled={disabled} aria-label="Backspace">⌫</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
