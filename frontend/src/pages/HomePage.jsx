import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';

export default function HomePage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/api/matches')
      .then((res) => setMatches(res.data))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-stadium-800 to-pitch-700/20 border border-slate-800 p-6 sm:p-10">
        <span className="inline-block text-xs font-semibold uppercase tracking-widest text-pitch-500 bg-pitch-500/10 border border-pitch-500/30 px-3 py-1 rounded-full mb-3">
          Live Match Centre
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Every ball in under a second, <span className="text-pitch-500">powered by AI</span>
        </h1>
        <p className="mt-3 text-slate-300 max-w-2xl text-sm sm:text-base">
          Real-time WebSocket scoreboards with sequence-based reconnect recovery, over predictions, live fan chat with AI moderation, and data-grounded Ask the Match Q&amp;A.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/matches/demo" className="px-5 py-2.5 rounded-xl bg-pitch-600 text-white font-semibold text-sm hover:bg-pitch-500 transition">
            Watch Demo Match Live
          </Link>
          <Link to="/signup" className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-200 font-medium text-sm hover:bg-slate-800 transition">
            Create Fan Account
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-white mb-3">Matches</h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading matches...</p>
        ) : error ? (
          <p role="alert" className="text-sm text-rose-400">{error}</p>
        ) : matches.length === 0 ? (
          <p className="text-sm text-slate-400">No matches available right now.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {matches.map((m) => (
              <Link
                key={m.id}
                to={`/matches/${m.id}`}
                className="block rounded-2xl bg-slate-900 border border-slate-800 hover:border-pitch-500/60 p-5 transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-pitch-500 uppercase">{m.status}</span>
                  <span className="text-xs text-slate-400">Innings {m.currentInnings}/2</span>
                </div>
                <p className="font-bold text-white">{m.title}</p>
                <p className="mt-2 text-2xl font-extrabold text-white tabular-nums">
                  {m.battingTeam} {m.runs}/{m.wickets} <span className="text-base font-medium text-slate-400">({m.overs} ov)</span>
                </p>
                <p className="mt-1 text-xs text-slate-400">CRR: {Number(m.runRate || 0).toFixed(2)}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
