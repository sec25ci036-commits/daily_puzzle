import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const linkClass = ({ isActive }) =>
  `border-3 border-ink px-3 py-1 font-bold ${isActive ? 'bg-ink text-paper' : 'bg-white shadow-hard-sm'}`;

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="border-b-3 border-ink bg-sun">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="text-2xl font-bold tracking-tight">🧩 Daily Puzzle</Link>

        <div className="flex items-center gap-2">
          {user && (
            <div
              className="flex items-center gap-1 border-3 border-ink bg-white px-3 py-1 font-bold shadow-hard-sm"
              title={`Current streak: ${user.currentStreak} days`}
              aria-label={`Current streak ${user.currentStreak} days`}
            >
              <span className={user.currentStreak > 0 ? 'flame' : 'grayscale'}>🔥</span>
              <span>{user.currentStreak}</span>
            </div>
          )}
          {user ? (
            <button className="nb-btn nb-btn-sm bg-white" onClick={() => { logout(); navigate('/'); }}>Log out</button>
          ) : (
            <Link to="/login" className="nb-btn nb-btn-sm bg-white">Log in</Link>
          )}
        </div>

        <nav className="flex w-full gap-2 sm:w-auto" aria-label="Main">
          <NavLink to="/" end className={linkClass}>Games</NavLink>
          <NavLink to="/leaderboard" className={linkClass}>Leaderboard</NavLink>
          {user && <NavLink to="/profile" className={linkClass}>Profile</NavLink>}
        </nav>
      </div>
    </header>
  );
}
