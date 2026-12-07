import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getError } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import GameCard from '../components/GameCard.jsx';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    api.get('/puzzle/games')
      .then((r) => !cancelled && setData(r.data))
      .catch((err) => !cancelled && setError(getError(err).message));
    return () => { cancelled = true; };
  }, [authLoading, user?.id]);

  if (error) return <p className="nb-card bg-rose font-bold">{error}</p>;
  if (!data) return <p className="p-8 text-center font-bold">Loading games...</p>;

  return (
    <div className="flex flex-col gap-6">
      <section className="nb-card bg-sky">
        <h1 className="text-3xl font-bold sm:text-4xl">Choose a game</h1>
        <p className="mt-1 font-medium">
          Every game has 10 levels. Finish a level to unlock the next one. Out of tries? The answer is revealed and you move on.
        </p>
        {user && (
          <p className="mt-3 font-bold">
            {data.totalSolved} {data.totalSolved === 1 ? 'level' : 'levels'} solved · solve at least one a day to keep your streak
          </p>
        )}
      </section>

      {!user && (
        <section className="nb-card flex flex-wrap items-center justify-between gap-3 bg-sun">
          <p className="font-bold">Log in to save your progress, build a streak and join the leaderboard.</p>
          <div className="flex gap-3">
            <Link to="/register" className="nb-btn bg-white">Sign up</Link>
            <Link to="/login" className="nb-btn bg-white">Log in</Link>
          </div>
        </section>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {data.games.map((g) => <GameCard key={g.game} g={g} loggedIn={Boolean(user)} />)}
      </div>
    </div>
  );
}
