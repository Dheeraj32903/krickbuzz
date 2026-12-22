import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BUCKETS = [
  { id: '0-5', label: '0-5 runs' },
  { id: '6-10', label: '6-10 runs' },
  { id: '11+', label: '11+ runs' },
];

export default function PredictionPanel({ match, myPredictions, onSubmitted }) {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const targetOver = match.nextPredictableOver;
  const targetInnings = match.currentInnings;
  const alreadyPredicted = myPredictions.find(
    (p) => p.innings === targetInnings && p.over === targetOver
  );

  const submit = async (bucket) => {
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      await api.post(`/api/matches/${match.id}/predictions`, {
        innings: targetInnings,
        over: targetOver,
        bucket,
      });
      setMessage(`Locked in "${bucket}" for Innings ${targetInnings}, Over ${targetOver}!`);
      onSubmitted?.();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="Over predictions" className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-semibold text-base text-white">Predict Over {targetOver}</h2>
        <span className="text-[11px] text-slate-400">10 pts exact · 3 pts adjacent</span>
      </div>

      {!user ? (
        <p className="text-sm text-slate-400 py-2">
          <Link to="/login" className="text-pitch-500 hover:underline font-medium">Log in</Link> to predict runs for the upcoming over.
        </p>
      ) : match.status === 'COMPLETED' ? (
        <p className="text-sm text-slate-400 py-2">Match completed — predictions are closed.</p>
      ) : (
        <>
          <p className="text-xs text-slate-400 mb-3">
            Innings {targetInnings}, Over {targetOver} locks automatically on its first delivery.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {BUCKETS.map((b) => {
              const selected = alreadyPredicted?.bucket === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={submitting || Boolean(alreadyPredicted)}
                  onClick={() => submit(b.id)}
                  className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                    selected
                      ? 'bg-pitch-600 text-white border-pitch-500'
                      : alreadyPredicted
                      ? 'bg-slate-800/50 text-slate-500 border-slate-800 cursor-not-allowed'
                      : 'bg-slate-950 text-slate-100 border-slate-700 hover:border-pitch-500 hover:text-pitch-100'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
          {alreadyPredicted && (
            <p className="mt-2 text-xs text-pitch-500">
              Your pick for Over {targetOver}: <strong>{alreadyPredicted.bucket}</strong>
            </p>
          )}
          {message && <p className="mt-2 text-xs text-pitch-100">{message}</p>}
          {error && <p role="alert" className="mt-2 text-xs text-rose-400">{error}</p>}
        </>
      )}

      {myPredictions.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-800">
          <p className="text-xs font-medium text-slate-400 mb-2">Your recent predictions</p>
          <ul className="space-y-1.5 max-h-32 overflow-y-auto feed-scroll">
            {myPredictions.slice(0, 6).map((p) => (
              <li key={p.id} className="flex items-center justify-between text-xs text-slate-300">
                <span>Inn {p.innings} · Ov {p.over}: <strong>{p.bucket}</strong></span>
                {p.points !== null ? (
                  <span className={p.points === 10 ? 'text-pitch-500 font-semibold' : p.points === 3 ? 'text-amber-300' : 'text-slate-500'}>
                    {p.actualRuns} runs → +{p.points} pts
                  </span>
                ) : (
                  <span className="text-slate-500">Pending</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
