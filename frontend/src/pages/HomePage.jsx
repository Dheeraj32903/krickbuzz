import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import TeamFlag from '../components/TeamFlag';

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
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-end justify-between border-b border-slate-200 pb-3.5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Live &amp; Recent Matches
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time ball-by-ball scores, scorecard, predictions, and fan chat.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading matches...</div>
      ) : error ? (
        <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : matches.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">No matches available right now.</div>
      ) : (
        <div className="space-y-3">
          {matches.map((m) => (
            <Link
              key={m.id}
              to={`/matches/${m.id}`}
              className="block rounded-2xl bg-white border border-slate-200 hover:border-orange-400 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 transition"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${m.status === 'COMPLETED' ? 'text-slate-500' : 'text-rose-600'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${m.status === 'COMPLETED' ? 'bg-slate-400' : 'bg-rose-500 animate-pulse'}`} />
                  {m.status} · Innings {m.currentInnings} of 2
                </span>
                <span className="font-mono text-xs text-slate-500">{m.oversLimit}-over match</span>
              </div>

              <p className="font-display text-base font-semibold text-slate-900 mb-3">{m.title}</p>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <TeamFlag team={m.teamA} size="md" />
                    <span className={`font-medium text-sm ${m.battingTeam === m.teamA ? 'text-slate-900 font-semibold' : 'text-slate-700'}`}>
                      {m.teamA}
                    </span>
                  </div>
                  <span className={`font-mono text-sm font-bold tabular-nums ${m.battingTeam === m.teamA ? 'text-orange-600' : 'text-slate-400'}`}>
                    {m.battingTeam === m.teamA ? `${m.runs}/${m.wickets} (${m.overs})` : '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <TeamFlag team={m.teamB} size="md" />
                    <span className={`font-medium text-sm ${m.battingTeam === m.teamB ? 'text-slate-900 font-semibold' : 'text-slate-700'}`}>
                      {m.teamB}
                    </span>
                  </div>
                  <span className={`font-mono text-sm font-bold tabular-nums ${m.battingTeam === m.teamB ? 'text-orange-600' : 'text-slate-400'}`}>
                    {m.battingTeam === m.teamB ? `${m.runs}/${m.wickets} (${m.overs})` : '—'}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">
                  {m.result || (m.targetRuns ? `Target: ${m.targetRuns} · CRR ${Number(m.runRate || 0).toFixed(2)}` : `CRR ${Number(m.runRate || 0).toFixed(2)}`)}
                </span>
                <span className="text-orange-600 font-semibold">Open match centre →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
