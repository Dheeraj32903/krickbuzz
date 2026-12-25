import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BUCKETS = [
  { id: '0-5', label: '0–5', hint: 'Quiet over' },
  { id: '6-10', label: '6–10', hint: 'Balanced' },
  { id: '11+', label: '11+', hint: 'Big over' },
];

export default function PredictionPanel({ match, myPredictions, onSubmitted, onSyncState }) {
  const { user } = useAuth();
  const [pending, setPending] = useState(null);
  const [error, setError] = useState(null);
  const inFlightRef = useRef(false);

  const targetOver = match.nextPredictableOver;
  const targetInnings = match.currentInnings;
  const overOutOfRange =
    !targetOver ||
    targetOver < 1 ||
    (typeof match.oversLimit === 'number' && match.oversLimit > 0 && targetOver > match.oversLimit);
  const alreadyPredicted = myPredictions.find(
    (p) => p.innings === targetInnings && p.over === targetOver
  );
  const pendingBucket =
    pending && pending.innings === targetInnings && pending.over === targetOver
      ? pending.bucket
      : null;
  const isLocked = Boolean(alreadyPredicted) || Boolean(pendingBucket) || overOutOfRange;

  // Clear error automatically when the match moves to a new predictable over.
  useEffect(() => {
    setError(null);
  }, [targetInnings, targetOver]);

  const submit = async (bucket) => {
    if (!user || overOutOfRange || alreadyPredicted || inFlightRef.current) return;
    inFlightRef.current = true;
    setError(null);
    setPending({ innings: targetInnings, over: targetOver, bucket });
    try {
      const res = await api.post(`/api/matches/${match.id}/predictions`, {
        innings: targetInnings,
        over: targetOver,
        bucket,
      });
      await onSubmitted?.(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
      const status = err?.response?.status;
      if (status === 400 || status === 409) {
        onSyncState?.();
      }
    } finally {
      inFlightRef.current = false;
      setPending(null);
    }
  };

  return (
    <section
      aria-label="Over predictions"
      className="rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.14)] p-4"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          {match.status === 'COMPLETED' || overOutOfRange ? 'Predictions' : `Predict Over ${targetOver}`}
        </h2>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          {match.status === 'COMPLETED' ? 'Closed' : overOutOfRange ? 'Locked' : `Inn ${targetInnings}`}
        </span>
      </div>

      {!user ? (
        <p className="text-xs text-slate-500 py-2">
          <Link to="/login" className="text-amber-600 hover:underline font-semibold">Log in</Link> to predict upcoming over runs.
        </p>
      ) : match.status === 'COMPLETED' ? (
        <p className="text-xs text-slate-500 py-1.5">Match finished — final scores below.</p>
      ) : overOutOfRange ? (
        <p className="text-xs text-slate-500 py-1.5">
          {targetInnings === 1
            ? 'Final over of innings 1 in progress — next innings opens shortly.'
            : 'Final over in progress — predictions closed.'}
        </p>
      ) : (
        <>
          <p className="text-[11px] text-slate-500 mb-3">
            {pendingBucket
              ? `Saving your pick for Over ${targetOver}...`
              : alreadyPredicted
              ? `Locked in — points post when Over ${targetOver} ends.`
              : 'Exact bucket = 10 pts · Adjacent = 3 pts'}
          </p>

          <div className="grid grid-cols-3 gap-2">
            {BUCKETS.map((b) => {
              const selected = alreadyPredicted?.bucket === b.id;
              const isSaving = !selected && pendingBucket === b.id;
              const active = selected || isSaving;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={isLocked}
                  aria-busy={isSaving}
                  onClick={() => submit(b.id)}
                  className={`py-2.5 px-1 rounded-xl border transition touch-manipulation flex flex-col items-center justify-center ${
                    active
                      ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                      : isLocked
                      ? 'bg-[#f6f2e8] text-slate-300 border-[#e5dec9] cursor-not-allowed'
                      : 'bg-[#f6f2e8] text-slate-900 border-[#e5dec9] [@media(hover:hover)]:hover:border-amber-500 [@media(hover:hover)]:hover:bg-[#fff8e6] [@media(hover:hover)]:hover:text-amber-700 active:scale-95 active:bg-amber-600 active:text-white active:border-amber-600'
                  }`}
                >
                  <span className="font-mono text-sm font-bold leading-none">{b.label}</span>
                  <span
                    className={`text-[10px] mt-1 leading-none ${
                      active ? 'text-amber-100' : isLocked ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {selected ? 'Selected' : isSaving ? 'Saving...' : b.hint}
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
            {myPredictions.map((p) => {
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
                      Inn {p.innings} · Ov {p.over}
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
