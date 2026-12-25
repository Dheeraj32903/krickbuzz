import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import TeamFlag from '../components/TeamFlag';
import FloatingKrikBot from '../components/FloatingKrikBot';

function shortCode(name) {
  const n = (name || '').toLowerCase();
  if (n.includes('india')) return 'IND';
  if (n.includes('australia')) return 'AUS';
  if (n.includes('england')) return 'ENG';
  if (n.includes('pakistan')) return 'PAK';
  if (n.includes('new zealand')) return 'NZ';
  if (n.includes('south africa')) return 'SA';
  return (name || '').slice(0, 3).toUpperCase();
}

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = () => {
    api
      .get('/api/matches')
      .then((mRes) => {
        setMatches(mRes.data);
        setError(null);
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleEnterMatch = (matchId) => {
    if (!user) {
      navigate('/login', { state: { from: `/matches/${matchId}` } });
      return;
    }
    navigate(`/matches/${matchId}`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pt-2 sm:pt-4">
      {loading ? (
        <div className="rounded-3xl bg-[#fdfbf6]/95 border border-[#e5dec9] p-14 text-center text-sm text-slate-600 shadow-sm">
          Loading match centre...
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl bg-rose-50 border border-rose-200 p-5 text-sm text-rose-700">
          {error}
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-3xl bg-[#fdfbf6]/95 border border-[#e5dec9] p-14 text-center text-sm text-slate-600 shadow-sm">
          No matches available right now.
        </div>
      ) : (
        matches.map((m) => {
          const isCompleted = m.status === 'COMPLETED';
          const teamABatting = m.battingTeam === m.teamA;
          const teamBBatting = m.battingTeam === m.teamB;
          const inn1Runs = m.currentInnings === 2 && m.targetRuns ? m.targetRuns - 1 : null;

          const teamAScore = teamABatting
            ? `${m.runs}/${m.wickets}`
            : inn1Runs !== null
            ? `${inn1Runs}`
            : '—';
          const teamASub = teamABatting ? `${m.overs} ov` : inn1Runs !== null ? '1st innings' : 'Yet to bat';

          const teamBScore = teamBBatting ? `${m.runs}/${m.wickets}` : '—';
          const teamBSub = teamBBatting ? `${m.overs} ov` : 'Yet to bat';

          const teamAWon = isCompleted && m.result?.toLowerCase().startsWith(m.teamA.toLowerCase());
          const teamBWon = isCompleted && m.result?.toLowerCase().startsWith(m.teamB.toLowerCase());

          const runsNeeded =
            m.currentInnings === 2 && m.targetRuns ? Math.max(0, m.targetRuns - m.runs) : null;
          const ballsLeft =
            m.currentInnings === 2
              ? Math.max(0, (m.oversLimit || 20) * 6 - (m.legalBalls || 0))
              : null;
          const rrr =
            runsNeeded !== null && ballsLeft > 0
              ? ((runsNeeded * 6) / ballsLeft).toFixed(2)
              : null;

          const headline = isCompleted
            ? m.result || 'Match completed'
            : runsNeeded !== null
            ? `${m.battingTeam} need ${runsNeeded} runs in ${ballsLeft} balls`
            : `${m.battingTeam} batting · Innings ${m.currentInnings} of 2`;

          return (
            <div
              key={m.id}
              className="rounded-[26px] bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.18)] overflow-hidden"
            >
              {/* Soft Amber Ribbon */}
              <div className={`h-1.5 w-full ${isCompleted ? 'bg-[#cfc6af]' : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400'}`} />

              <div className="p-5 sm:p-8">
                {/* Top metadata row */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] px-2.5 py-1 rounded-full border ${
                        isCompleted
                          ? 'bg-[#f2ede0] text-slate-600 border-[#e2d8c0]'
                          : 'bg-rose-50 text-rose-600 border-rose-200'
                      }`}
                    >
                      {!isCompleted && <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />}
                      {m.status}
                    </span>
                    <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                      {m.title}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 uppercase tracking-wider">
                    T20 · {m.oversLimit} ov
                  </span>
                </div>

                {/* Warm Ivory Scoreboard Grid */}
                <div className="mt-7 grid grid-cols-2 gap-4 sm:gap-10">
                  {[
                    { name: m.teamA, score: teamAScore, sub: teamASub, active: teamABatting, won: teamAWon },
                    { name: m.teamB, score: teamBScore, sub: teamBSub, active: teamBBatting, won: teamBWon },
                  ].map((t, idx) => {
                    const highlight = isCompleted ? t.won : t.active;
                    return (
                      <div
                        key={t.name}
                        className={`flex flex-col rounded-2xl p-3.5 sm:p-5 border ${
                          highlight
                            ? 'bg-[#fff8e6] border-amber-300/90'
                            : 'bg-[#f6f2e8]/90 border-[#e8e0cc]'
                        } ${idx === 1 ? 'items-end text-right' : 'items-start text-left'}`}
                      >
                        <div className={`flex items-center gap-2.5 ${idx === 1 ? 'flex-row-reverse' : ''}`}>
                          <TeamFlag team={t.name} size="lg" />
                          <div>
                            <div className={`flex items-center gap-1.5 ${idx === 1 ? 'flex-row-reverse' : ''}`}>
                              <span className="font-display text-base sm:text-xl font-bold tracking-tight text-slate-900">
                                {shortCode(t.name)}
                              </span>
                              {!isCompleted && t.active && (
                                <span className="h-2 w-2 rounded-full bg-amber-500" />
                              )}
                              {t.won && (
                                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-600 text-white">
                                  Won
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500">{t.name}</p>
                          </div>
                        </div>

                        <p
                          className={`mt-3 font-display text-3xl sm:text-5xl font-extrabold tabular-nums tracking-tight leading-none ${
                            highlight ? 'text-amber-700' : t.score === '—' ? 'text-slate-300' : 'text-slate-900'
                          }`}
                        >
                          {t.score}
                        </p>
                        <p className="mt-1.5 font-mono text-[11px] text-slate-500">{t.sub}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Status + Live Stats */}
                <div className="mt-5 pt-4 border-t border-[#e8e0cc] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-sm sm:text-base font-bold text-slate-900">
                    {headline}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-slate-600">
                    <span>CRR <strong className="text-slate-900">{Number(m.runRate || 0).toFixed(2)}</strong></span>
                    {!isCompleted && rrr !== null && (
                      <span>RRR <strong className="text-amber-700">{rrr}</strong></span>
                    )}
                    {m.targetRuns && (
                      <span>Target <strong className="text-slate-900">{m.targetRuns}</strong></span>
                    )}
                    {!isCompleted && m.striker && (
                      <span className="text-slate-700">
                        {m.striker}* · {m.currentBowler}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}

      {/* Standalone Attractive Enter Match Centre CTA Button */}
      {!loading && !error && matches.length > 0 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => handleEnterMatch(matches[0].id)}
            className="group w-full sm:w-auto min-w-[260px] inline-flex items-center justify-center gap-3 px-8 py-3.5 rounded-full bg-gradient-to-r from-amber-500 via-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-display text-base font-bold tracking-tight shadow-[0_12px_28px_-6px_rgba(217,119,6,0.5)] hover:shadow-[0_16px_34px_-6px_rgba(217,119,6,0.6)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all"
          >
            <span>Enter Match Centre</span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/20 transition-transform group-hover:translate-x-0.5">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </span>
          </button>
        </div>
      )}

      <FloatingKrikBot matchId={matches[0]?.id || 'demo'} hasBottomNav={false} />
    </div>
  );
}
