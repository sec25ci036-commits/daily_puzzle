import { useEffect, useState } from 'react';
import api, { getError } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';

const TABS = [
  { type: 'current', label: 'Current Streak', bg: 'bg-sun', unit: '🔥' },
  { type: 'longest', label: 'Longest Streak', bg: 'bg-rose', unit: '🏆' },
  { type: 'total', label: 'Total Solves', bg: 'bg-mint', unit: '✅' },
];
const MEDAL = ['🥇', '🥈', '🥉'];

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [type, setType] = useState('current');
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState('');
  const tab = TABS.find((t) => t.type === type);

  useEffect(() => {
    setEntries(null);
    setError('');
    api.get('/leaderboard', { params: { type } })
      .then(({ data }) => setEntries(data.entries))
      .catch((err) => setError(getError(err).message));
  }, [type]);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold">Leaderboard</h1>

      <div role="tablist" className="flex flex-wrap gap-3">
        {TABS.map((t) => (
          <button
            key={t.type}
            role="tab"
            aria-selected={type === t.type}
            onClick={() => setType(t.type)}
            className={`nb-tab ${type === t.type ? t.bg : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="nb-card bg-rose font-bold">{error}</p>}
      {!entries && !error && <p className="font-bold">Loading...</p>}
      {entries?.length === 0 && (
        <p className="nb-card font-bold">No one is on the board yet. Solve today's puzzle to be first.</p>
      )}

      {entries?.length > 0 && (
        <ol className="flex flex-col gap-3">
          {entries.map((e) => (
            <li
              key={e.userId}
              className={`flex items-center gap-3 border-3 border-ink px-3 py-3 shadow-hard-sm ${e.userId === user?.id ? tab.bg : 'bg-white'}`}
            >
              <span className="w-10 text-center text-xl font-bold">{MEDAL[e.rank - 1] || e.rank}</span>
              <span className="min-w-0 flex-1 truncate font-bold">
                {e.name}{e.userId === user?.id && ' (you)'}
              </span>
              <span className="text-lg font-bold">{tab.unit} {e.value}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
