import { Link } from 'react-router-dom';
import { GAME_STYLES } from '../utils/games.js';

// The 10 levels of one game: solved, out of tries, current, or locked
export default function LevelMap({ game, levels, active }) {
  const style = GAME_STYLES[game];

  return (
    <nav aria-label="Levels" className="grid grid-cols-5 gap-2 sm:grid-cols-10">
      {levels.map(({ level, status }) => {
        const isActive = level === active;
        const base = `flex h-12 items-center justify-center border-3 border-ink text-lg font-bold ${isActive ? 'shadow-hard' : ''}`;
        const label = `Level ${level}: ${status}`;

        if (status === 'locked') {
          return (
            <span key={level} className={`${base} bg-white opacity-50`} aria-label={label} title="Finish the earlier levels to unlock">
              🔒
            </span>
          );
        }
        const color = status === 'solved' ? style.bg : status === 'failed' ? 'bg-miss' : 'bg-white';
        return (
          <Link
            key={level}
            to={`/play/${game}/${level}`}
            aria-label={label}
            aria-current={isActive ? 'step' : undefined}
            className={`${base} ${color} ${isActive ? '-translate-x-0.5 -translate-y-0.5' : ''}`}
          >
            {status === 'solved' ? '✓' : status === 'failed' ? '✗' : level}
          </Link>
        );
      })}
    </nav>
  );
}
