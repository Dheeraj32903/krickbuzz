import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BUCKETS = [
  { id: '0-5', label: '0–5', hint: 'Quiet over' },
  { id: '6-10', label: '6–10', hint: 'Balanced' },
  { id: '11+', label: '11+', hint: 'Big over' },
];

export default function PredictionPanel({ match, myPredictions, onSubmitted }) {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const targetOver = match.nextPredictableOver;
  const targetInnings = match.currentInnings;
  const alreadyPredicted = myPredictions.find(
    (p) => p.innings === targetInnings && p.over === targetOver
  );

  // Clear error automatically when the match moves to a new predictable over.
  useEffect(() => {
    setError(null);
  }, [targetInnings, targetOver]);

  const submit = async (bucket) => {
    setError(null);
    setSubmitting(true);
    try {
      await api.post(`/api/matches/${match.id}/predictions`, {
        innings: targetInnings,
        over: targetOver,
        bucket,
      });
      onSubmitted?.();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Over predictions"
      className="rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.14)] p-4"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          {match.status === 'COMPLETED' ? 'Predictions' : `Predict Over ${targetOver}`}
        </h2>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          {match.status === 'COMPLETED' ? 'Closed' : `Inn ${targetInnings}`}
        </span>
      </div>

      {!user ? (
        <p className="text-xs text-slate-500 py-2">
          <Link to="/login" className="text-amber-600 hover:underline font-semibold">Log in</Link> to predict upcoming over runs.
        </p>
      ) : match.status === 'COMPLETED' ? (
        <p className="text-xs text-slate-500 py-1.5">Match finished — final scores below.</p>
      ) : (
        <>
          <p className="text-[11px] text-slate-500 mb-3">
            {alreadyPredicted
              ? `Locked in — points post when Over ${targetOver} ends.`
              : 'Exact bucket = 10 pts · Adjacent = 3 pts'}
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
                  className={`py-2.5 px-1 rounded-xl border transition flex flex-col items-center justify-center ${
                    selected
                      ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                      : alreadyPredicted
                      ? 'bg-[#f6f2e8] text-slate-300 border-[#e5dec9] cursor-not-allowed'
                      : 'bg-[#f6f2e8] text-slate-900 border-[#e5dec9] hover:border-amber-500 hover:bg-[#fff8e6] hover:text-amber-700 active:scale-95'
                  }`}
                >
                  <span className="font-mono text-sm font-bold leading-none">{b.label}</span>
                  <span
                    className={`text-[10px] mt-1 leading-none ${
                      selected ? 'text-amber-100' : alreadyPredicted ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {selected ? 'Selected' : b.hint}
                  </span>
                </button>
              );
            })}
          </div>

          {error && (
            <p role="alert" className="mt-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}
        </>
      )}

      {myPredictions.length > 0 && (
        <div className="mt-3.5 pt-3 border-t border-slate-100">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Your Picks
          </p>
          <ul className="space-y-1.5 max-h-36 overflow-y-auto feed-scroll">
            {myPredictions.slice(0, 5).map((p) => {
              const scored = p.points !== null;
              const badgeCls = !scored
                ? 'bg-slate-100 text-slate-500 border-slate-200'
                : p.points === 10
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : p.points === 3
                ? 'bg-sky-50 text-sky-700 border-sky-200'
                : 'bg-slate-100 text-slate-500 border-slate-200';

              return (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#f6f2e8] border border-[#e5dec9] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-semibold text-slate-900">
                      Ov {p.over}
                    </span>
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                      {p.bucket}
                    </span>
                    {scored && (
                      <span className="text-[11px] text-slate-500 truncate">
                        ({p.actualRuns} runs)
                      </span>
                    )}
                  </div>

                  <span className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${badgeCls}`}>
                    {!scored ? 'Waiting' : p.points === 10 ? 'Exact +10' : p.points === 3 ? 'Close +3' : '0 pts'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
