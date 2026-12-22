import { useState } from 'react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminControlBar({ match, onUpdated }) {
  const { isAdmin } = useAuth();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);

  if (!isAdmin) return null;

  const trigger = async (action) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      await api.post(`/api/matches/${match.id}/simulate`, { action });
      setMsg(`Action "${action}" executed.`);
      onUpdated?.();
    } catch (e) {
      setErr(getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Admin simulator controls" className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3 flex flex-wrap items-center justify-between gap-2">
      <div className="text-xs text-amber-200">
        <strong className="uppercase tracking-wider mr-2">Admin Controls</strong>
        Status: {match.status}
        {msg && <span className="ml-3 text-pitch-100">{msg}</span>}
        {err && <span className="ml-3 text-rose-300">{err}</span>}
      </div>
      <div className="flex items-center gap-2">
        <button type="button" disabled={busy || match.status === 'COMPLETED'} onClick={() => trigger('STEP')} className="text-xs px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 disabled:opacity-50 transition">
          Bowl Next Ball
        </button>
        {match.simEnabled ? (
          <button type="button" disabled={busy} onClick={() => trigger('PAUSE')} className="text-xs px-3 py-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/20 disabled:opacity-50 transition">
            Pause
          </button>
        ) : (
          <button type="button" disabled={busy || match.status === 'COMPLETED'} onClick={() => trigger('START')} className="text-xs px-3 py-1.5 rounded-lg bg-pitch-600 text-white hover:bg-pitch-500 disabled:opacity-50 transition">
            Resume
          </button>
        )}
      </div>
    </section>
  );
}
