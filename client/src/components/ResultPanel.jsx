import { Link } from 'react-router-dom';
import ShareButton from './ShareButton.jsx';

export default function ResultPanel({ puzzle, state, streak, newBadges = [] }) {
  const won = state.solved;
  const next = puzzle.level < puzzle.totalLevels ? puzzle.level + 1 : null;

  return (
    <section className={`nb-card ${won ? 'bg-mint' : 'bg-rose'}`} aria-live="polite">
      <h2 className="text-2xl font-bold">{won ? '🎉 Level complete!' : '💡 Out of tries'}</h2>

      {won ? (
        <p className="mt-1 font-medium">
          You got it in {state.attemptsUsed} {state.attemptsUsed === 1 ? 'try' : 'tries'} and scored {state.score} points.
        </p>
      ) : (
        <>
          <p className="mt-1 font-medium">Here is the answer:</p>
          <p className="mt-2 inline-block border-3 border-ink bg-white px-4 py-2 text-2xl font-bold shadow-hard-sm">
            {state.answer}
          </p>
          <p className="mt-2 font-medium">No points for this level, but the next one is unlocked.</p>
        </>
      )}

      {won && streak > 0 && (
        <p className="mt-2 text-lg font-bold"><span className="flame">🔥</span> {streak}-day streak</p>
      )}

      {newBadges.length > 0 && (
        <div className="mt-3 border-3 border-ink bg-white p-3 shadow-hard-sm">
          <p className="font-bold">New badge unlocked!</p>
          {newBadges.map((b) => <p key={b.type} className="text-lg">{b.emoji} {b.label}</p>)}
        </div>
      )}

      {!next && (
        <p className="mt-3 border-3 border-ink bg-white px-3 py-2 font-bold shadow-hard-sm">
          🏆 You finished all {puzzle.totalLevels} levels of {puzzle.title}!
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {next && <Link to={`/play/${puzzle.game}/${next}`} className="nb-btn bg-sun">Next level →</Link>}
        <ShareButton puzzle={puzzle} state={state} streak={streak} />
        <Link to="/" className="nb-btn bg-white">All games</Link>
      </div>
    </section>
  );
}
