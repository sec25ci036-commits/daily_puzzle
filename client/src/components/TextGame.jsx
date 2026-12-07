import { useState } from 'react';

const PLACEHOLDER = {
  riddle: 'Type your answer',
  sequence: 'Next number',
  emoji: 'Tamil movie name',
  scramble: 'Unscrambled word',
};

// Game-specific presentation of the question
function Question({ puzzle }) {
  switch (puzzle.game) {
    case 'sequence':
      return (
        <div className="flex flex-wrap gap-2" aria-label={puzzle.question}>
          {puzzle.question.split(',').map((n, i) => {
            const isGap = n.trim() === '?';
            return (
              <span
                key={i}
                className={`flex h-14 min-w-14 items-center justify-center border-3 border-ink px-2 text-2xl font-bold shadow-hard-sm ${isGap ? 'bg-sun' : 'bg-white'}`}
              >
                {n.trim()}
              </span>
            );
          })}
        </div>
      );
    case 'emoji':
      return (
        <div className="flex flex-col gap-4">
          <p className="text-center text-6xl leading-tight sm:text-7xl" aria-label="Emoji clue">{puzzle.question}</p>
          <p className="text-center font-bold">Guess the Tamil movie</p>
          {puzzle.details && (
            <dl className="grid gap-2 sm:grid-cols-3">
              {[['🎭 Actor', puzzle.details.actor], ['🌟 Actress', puzzle.details.actress], ['🎬 Director', puzzle.details.director]].map(([label, name]) => (
                <div key={label} className="border-3 border-ink bg-paper px-3 py-2 shadow-hard-sm">
                  <dt className="text-sm font-medium">{label}</dt>
                  <dd className="font-bold">{name}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      );
    case 'scramble':
      return (
        <div className="flex flex-wrap justify-center gap-2" aria-label={`Scrambled letters ${puzzle.question}`}>
          {puzzle.question.split('').map((ch, i) => (
            <span
              key={i}
              className={`flex h-12 w-12 items-center justify-center border-3 border-ink bg-white text-2xl font-bold shadow-hard-sm ${i % 2 ? 'rotate-3' : '-rotate-3'}`}
            >
              {ch}
            </span>
          ))}
        </div>
      );
    default:
      return <p className="text-xl font-medium leading-snug sm:text-2xl">“{puzzle.question}”</p>;
  }
}

export default function TextGame({ puzzle, state, onSubmit, disabled }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!value.trim() || busy) return;
    setBusy(true);
    const err = await onSubmit(value.trim());
    setBusy(false);
    if (err) setError(err);
    else {
      setError('');
      setValue('');
    }
    if (err) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
    }
  };

  const left = puzzle.maxAttempts - state.attemptsUsed;

  return (
    <div className="flex flex-col gap-5">
      <Question puzzle={puzzle} />

      <div className="flex items-center gap-2" aria-label={`${left} tries left`}>
        {Array.from({ length: puzzle.maxAttempts }, (_, i) => (
          <span key={i} className={`h-5 w-5 border-3 border-ink ${i < state.attemptsUsed ? 'bg-rose' : 'bg-white'}`} />
        ))}
        <span className="ml-1 font-bold">{left} {left === 1 ? 'try' : 'tries'} left</span>
      </div>

      {state.guesses.length > 0 && (
        <ul className="flex flex-col gap-2">
          {state.guesses.map((g, i) => (
            <li key={i} className={`border-3 border-ink px-3 py-2 font-bold ${g.correct ? 'bg-mint' : 'bg-white'}`}>
              {g.correct ? '✅' : '❌'} {g.guess}
            </li>
          ))}
        </ul>
      )}

      {!disabled && (
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" noValidate>
          <input
            className={`nb-input ${shake ? 'shake' : ''}`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={PLACEHOLDER[puzzle.game]}
            inputMode={puzzle.game === 'sequence' ? 'numeric' : 'text'}
            maxLength={100}
            autoFocus
            autoComplete="off"
            aria-label="Your answer"
          />
          <button type="submit" className="nb-btn bg-ink text-paper" disabled={busy || !value.trim()}>
            Submit
          </button>
        </form>
      )}
      <p className="min-h-6 font-bold" role="alert">{error}</p>
    </div>
  );
}
