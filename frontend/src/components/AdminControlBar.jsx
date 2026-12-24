import { useState } from 'react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminControlBar({ match, onUpdated, onReset }) {
  const { isAdmin } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  if (!isAdmin) return null;

  const trigger = async (action) => {
    setBusy(true);
    setErr(null);
    try {
      const res = await api.post(`/api/matches/${match.id}/simulate`, { action });
      if (action === 'RESET') {
        onReset?.(res.data?.match);
      } else {
        onUpdated?.();
      }
    } catch (e) {
      setErr(getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label="Admin simulator controls"
      className="rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.14)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 text-xs text-slate-600">
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
          Admin
        </span>
        <span className="font-mono font-medium text-slate-700">{match.status}</span>
        {err && <span className="text-rose-600 font-medium">{err}</span>}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={busy || match.status === 'COMPLETED'}
          onClick={() => trigger('STEP')}
          className="text-xs px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 disabled:opacity-50 transition"
        >
          Next Ball
        </button>
        {match.simEnabled ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => trigger('PAUSE')}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-50 transition"
          >
            Pause
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || match.status === 'COMPLETED'}
            onClick={() => trigger('START')}
            className="text-xs px-3 py-1.5 rounded-lg bg-amber-500 text-white font-semibold hover:bg-amber-600 disabled:opacity-50 transition"
          >
            Resume
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => trigger('RESET')}
          className="text-xs px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50/70 text-rose-700 font-semibold hover:bg-rose-100 disabled:opacity-50 transition"
        >
          Restart Match
        </button>
      </div>
    </section>
  );
}
