import { Link } from 'react-router-dom';
import { GAME_STYLES } from '../utils/games.js';

export default function GameCard({ g, loggedIn }) {
  const style = GAME_STYLES[g.game];
  const pct = (g.completed / g.totalLevels) * 100;

  let cta = 'Play';
  if (loggedIn && g.complete) cta = 'Review levels';
  else if (loggedIn && g.completed > 0) cta = `Continue · Level ${g.currentLevel}`;
  else if (loggedIn) cta = 'Start';

  return (
    <article className="flex flex-col border-3 border-ink bg-white shadow-hard">
      <header className={`border-b-3 border-ink px-4 py-3 ${style.bg}`}>
        <h2 className="text-xl font-bold">{style.emoji} {style.label}</h2>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-4 py-4">
        <p className="font-medium">{style.tagline}</p>

        <div>
          <div className="h-5 border-3 border-ink bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={g.totalLevels} aria-valuenow={g.completed} aria-label={`${g.completed} of ${g.totalLevels} levels done`}>
            <div className={`h-full ${style.bg}`} style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-sm font-bold">
            {g.complete ? '🏆 All levels done' : `Level ${g.currentLevel} of ${g.totalLevels}`}
            {loggedIn && ` · ${g.solved} solved`}
          </p>
        </div>
      </div>

      <footer className="border-t-3 border-ink px-4 py-3">
        <Link to={`/play/${g.game}`} className={`nb-btn w-full ${g.complete ? 'bg-white' : style.bg}`}>
          {cta}
        </Link>
      </footer>
    </article>
  );
}
