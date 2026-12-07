import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import api, { getError } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { GAME_STYLES } from '../utils/games.js';
import WordGuess from '../components/WordGuess.jsx';
import TextGame from '../components/TextGame.jsx';
import ResultPanel from '../components/ResultPanel.jsx';
import LevelMap from '../components/LevelMap.jsx';

const BackButton = () => <Link to="/" className="nb-btn nb-btn-sm w-fit bg-white">← All games</Link>;

function Level({ game, level }) {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [puzzle, setPuzzle] = useState(null);
  const [state, setState] = useState(null);
  const [map, setMap] = useState(null);
  const [error, setError] = useState('');
  const [streak, setStreak] = useState(0);
  const [newBadges, setNewBadges] = useState([]);
  const [showResult, setShowResult] = useState(false);
  const [hintBusy, setHintBusy] = useState(false);
  const timer = useRef();

  const loadMap = useCallback(
    () => api.get(`/puzzle/${game}/levels`).then((r) => setMap(r.data.levels)).catch(() => {}),
    [game]
  );

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    api.get(`/puzzle/${game}/levels/${level}`)
      .then(({ data }) => {
        if (cancelled) return;
        setPuzzle(data.puzzle);
        setState(data.state || null);
        setStreak(user?.currentStreak || 0);
        setShowResult(Boolean(data.state?.finished));
      })
      .catch((err) => !cancelled && setError(getError(err).message));
    loadMap();
    return () => { cancelled = true; clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id, game, level]);

  // Returns an error string, or null on success
  const submit = useCallback(async (answer) => {
    try {
      const { data } = await api.post('/puzzle/submit', { game, level: Number(level), answer });
      setState((prev) => ({
        ...prev,
        guesses: [...prev.guesses, { guess: answer, feedback: data.feedback || undefined, correct: data.correct }],
        attemptsUsed: data.attemptsUsed,
        solved: data.solved,
        finished: data.finished,
        score: data.score,
        answer: data.answer,
      }));
      setStreak(data.streak);
      setNewBadges(data.newBadges);
      if (data.finished) {
        // Let the last tile flip finish before the result card appears
        timer.current = setTimeout(() => { setShowResult(true); loadMap(); }, game === 'wordguess' ? 1800 : 300);
        refreshUser();
      }
      return null;
    } catch (err) {
      return getError(err).message;
    }
  }, [game, level, refreshUser, loadMap]);

  const getHint = async () => {
    setHintBusy(true);
    try {
      const { data } = await api.post('/puzzle/hint', { game, level: Number(level) });
      setState((prev) => ({ ...prev, hint: data.hint, hintUsed: true }));
    } catch (err) {
      setError(getError(err).message);
    } finally {
      setHintBusy(false);
    }
  };

  if (error && !puzzle) {
    return (
      <div className="flex flex-col gap-4">
        <BackButton />
        <p className="nb-card bg-rose font-bold">{error}</p>
        <Link to={`/play/${game}`} className="nb-btn w-fit">Go to my current level</Link>
      </div>
    );
  }
  if (!puzzle) return <p className="p-8 text-center font-bold">Loading level...</p>;

  const style = GAME_STYLES[game];
  const GameUI = game === 'wordguess' ? WordGuess : TextGame;
  const locked = Boolean(state?.finished);

  return (
    <div className="flex flex-col gap-6">
      <BackButton />

      <section className={`nb-card ${style.bg}`}>
        <p className="font-bold">Level {puzzle.level} of {puzzle.totalLevels}</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{style.emoji} {style.label}</h1>
        <p className="mt-1 font-medium">{puzzle.maxAttempts} tries · <span className="capitalize">{puzzle.difficulty}</span></p>
      </section>

      {map && <LevelMap game={game} levels={map} active={puzzle.level} />}

      {!user ? (
        <section className="nb-card text-center">
          <p className="text-xl font-bold">Log in to play.</p>
          <p className="mt-1">Your progress, streak and score are saved to your account.</p>
          <div className="mt-4 flex justify-center gap-3">
            <Link to="/register" className="nb-btn">Create account</Link>
            <Link to="/login" className="nb-btn bg-white">Log in</Link>
          </div>
        </section>
      ) : (
        <>
          <section className="nb-card">
            <GameUI puzzle={puzzle} state={state} onSubmit={submit} disabled={locked} />

            {!locked && puzzle.hasHint && (
              <div className="mt-4 border-t-3 border-ink pt-4">
                {state.hint ? (
                  <p className="border-3 border-ink bg-sun px-3 py-2 font-bold">💡 {state.hint}</p>
                ) : (
                  <button className="nb-btn nb-btn-sm bg-white" onClick={getHint} disabled={hintBusy}>
                    💡 Show hint (-20 points)
                  </button>
                )}
                {error && <p className="mt-2 font-bold" role="alert">{error}</p>}
              </div>
            )}
          </section>

          {showResult && <ResultPanel puzzle={puzzle} state={state} streak={streak} newBadges={newBadges} />}
        </>
      )}
    </div>
  );
}

// /play/:game/:level (key resets all state when the level changes)
export function PlayPage() {
  const { game, level } = useParams();
  return <Level key={`${game}-${level}`} game={game} level={level} />;
}

// /play/:game sends you to your current level
export function PlayRedirect() {
  const { game } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading) return;
    api.get(`/puzzle/${game}/levels`)
      .then(({ data }) => navigate(`/play/${game}/${data.currentLevel ?? data.levels.length}`, { replace: true }))
      .catch((err) => setError(getError(err).message));
  }, [game, loading, user?.id, navigate]);

  if (error) return <div className="flex flex-col gap-4"><BackButton /><p className="nb-card bg-rose font-bold">{error}</p></div>;
  return <p className="p-8 text-center font-bold">Loading...</p>;
}

export default PlayPage;
