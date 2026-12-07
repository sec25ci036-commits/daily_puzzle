import { useEffect, useState } from 'react';
import api, { getError } from '../api/client';
import Heatmap from '../components/Heatmap.jsx';
import { GAME_STYLES } from '../utils/games.js';

function Stat({ label, value, bg }) {
  return (
    <div className={`border-3 border-ink p-3 shadow-hard-sm ${bg}`}>
      <p className="text-3xl font-bold">{value}</p>
      <p className="font-medium">{label}</p>
    </div>
  );
}

export default function ProfilePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/profile').then((r) => setData(r.data)).catch((err) => setError(getError(err).message));
  }, []);

  if (error) return <p className="nb-card bg-rose font-bold">{error}</p>;
  if (!data) return <p className="p-8 text-center font-bold">Loading...</p>;

  const { user, stats, badges, dayCounts, history, today, progress } = data;

  return (
    <div className="flex flex-col gap-6">
      <section className="nb-card bg-sky">
        <h1 className="text-3xl font-bold">{user.name}</h1>
        <p className="font-medium">{user.email}</p>
      </section>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-label="Stats">
        <Stat label="Current streak 🔥" value={stats.currentStreak} bg="bg-sun" />
        <Stat label="Longest streak 🏆" value={stats.longestStreak} bg="bg-rose" />
        <Stat label="Levels solved" value={stats.totalSolves} bg="bg-mint" />
        <Stat label="Total points" value={stats.totalScore} bg="bg-grape" />
      </section>

      <section className="nb-card">
        <h2 className="mb-3 text-xl font-bold">Game progress</h2>
        <ul className="flex flex-col gap-3">
          {progress.map((p) => (
            <li key={p.game}>
              <p className="flex justify-between font-bold">
                <span>{GAME_STYLES[p.game].emoji} {GAME_STYLES[p.game].label}</span>
                <span>{p.completed}/{p.totalLevels} done · {p.solved} solved</span>
              </p>
              <div className="mt-1 h-4 border-3 border-ink bg-white">
                <div className={`h-full ${GAME_STYLES[p.game].bg}`} style={{ width: `${(p.completed / p.totalLevels) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="nb-card">
        <h2 className="mb-3 text-xl font-bold">Badges</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {badges.map((b) => (
            <li
              key={b.type}
              className={`border-3 border-ink p-3 text-center font-bold ${b.earned ? 'bg-sun shadow-hard-sm' : 'bg-white opacity-50 grayscale'}`}
            >
              <span className="text-4xl">{b.emoji}</span>
              <p>{b.label}</p>
              <p className="text-sm font-medium">{b.earned ? 'Earned' : 'Locked'}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="nb-card">
        <h2 className="mb-3 text-xl font-bold">Solved days</h2>
        <Heatmap dayCounts={dayCounts} today={today} />
      </section>

      <section className="nb-card">
        <h2 className="mb-3 text-xl font-bold">Recent solves</h2>
        {history.length === 0 ? (
          <p className="font-medium">Nothing yet. Solve any level today to start your streak.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {history.slice(0, 10).map((h) => (
              <li key={`${h.date}-${h.game}-${h.level}`} className="flex items-center justify-between border-3 border-ink bg-white px-3 py-2">
                <span className="font-bold">{GAME_STYLES[h.game].emoji} {GAME_STYLES[h.game].label} · Level {h.level}</span>
                <span className="font-medium">{h.date} · {h.score} pts</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
