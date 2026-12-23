import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BUCKETS = [
  { id: '0-5', label: '0–5' },
  { id: '6-10', label: '6–10' },
  { id: '11+', label: '11+' },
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
      setMessage(`Picked ${bucket} runs for Over ${targetOver}`);
      onSubmitted?.();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="Over predictions" className="rounded-2xl bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          {match.status === 'COMPLETED' ? 'Predictions' : `Predict Over ${targetOver}`}
        </h2>
        <span className="font-mono text-[11px] text-slate-500">10 / 3 pts</span>
      </div>

      {!user ? (
        <p className="text-sm text-slate-500 py-1">
          <Link to="/login" className="text-orange-600 hover:underline font-medium">Log in</Link> to predict runs.
        </p>
      ) : match.status === 'COMPLETED' ? (
        <p className="text-xs text-slate-500 py-1">Match finished.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {BUCKETS.map((b) => {
              const selected = alreadyPredicted?.bucket === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={submitting || Boolean(alreadyPredicted)}
                  onClick={() => submit(b.id)}
                  className={`py-2.5 rounded-xl font-mono text-sm font-bold border transition ${
                    selected
                      ? 'bg-orange-600 text-white border-orange-600'
                      : alreadyPredicted
                      ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-orange-500 hover:text-orange-700'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
          {message && <p className="mt-2 text-xs text-orange-700 font-medium">{message}</p>}
          {error && <p role="alert" className="mt-2 text-xs text-rose-600">{error}</p>}
        </>
      )}

      {myPredictions.length > 0 && (
        <ul className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 max-h-32 overflow-y-auto feed-scroll">
          {myPredictions.slice(0, 5).map((p) => (
            <li key={p.id} className="flex items-center justify-between text-xs text-slate-700">
              <span className="font-mono">Ov {p.over}: {p.bucket}</span>
              {p.points !== null ? (
                <span className={`font-mono font-semibold ${p.points === 10 ? 'text-orange-600' : p.points === 3 ? 'text-sky-600' : 'text-slate-400'}`}>
                  {p.actualRuns}r (+{p.points})
                </span>
              ) : (
                <span className="text-slate-400">Pending</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
