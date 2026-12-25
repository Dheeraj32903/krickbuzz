import { useMemo, useState } from 'react';

function getBallTag(ball) {
  if (ball.wicket) return { label: 'W', cls: 'bg-rose-600 text-white' };
  if (ball.extraType !== 'NONE') {
    const prefix =
      ball.extraType === 'WIDE'
        ? 'WD'
        : ball.extraType === 'NO_BALL'
        ? 'NB'
        : ball.extraType === 'BYE'
        ? 'B'
        : 'LB';
    return { label: `${prefix}${ball.extraRuns > 1 ? '+' + ball.extraRuns : ''}`, cls: 'bg-sky-50 text-sky-700 border border-sky-200' };
  }
  if (ball.runsOffBat === 6) return { label: '6', cls: 'bg-amber-600 text-white' };
  if (ball.runsOffBat === 4) return { label: '4', cls: 'bg-sky-600 text-white' };
  if (ball.runsOffBat === 0) return { label: '•', cls: 'bg-slate-100 text-slate-500 border border-slate-200' };
  return { label: String(ball.runsOffBat), cls: 'bg-white text-slate-900 border border-slate-300' };
}

const FILTERS = [
  { id: 'all', label: 'All Balls' },
  { id: 'boundaries', label: '4s & 6s' },
  { id: 'wickets', label: 'Wickets' },
];

export default function BallFeed({ balls, loading }) {
  const [filter, setFilter] = useState('all');

  const ordered = useMemo(() => {
    const sorted = [...balls].sort((a, b) => b.seq - a.seq);
    if (filter === 'boundaries') return sorted.filter((b) => b.runsOffBat === 4 || b.runsOffBat === 6);
    if (filter === 'wickets') return sorted.filter((b) => b.wicket);
    return sorted;
  }, [balls, filter]);

  const overTotals = useMemo(() => {
    const map = new Map();
    for (const b of balls) {
      const key = `${b.innings}-${b.over}`;
      const cur = map.get(key) || { runs: 0, wickets: 0, legal: 0, score: '' };
      cur.runs += b.totalRuns || 0;
      if (b.wicket) cur.wickets += 1;
      if (b.legal) cur.legal += 1;
      cur.score = `${b.scoreRuns}/${b.scoreWickets}`;
      map.set(key, cur);
    }
    return map;
  }, [balls]);

  return (
    <section
      aria-label="Ball-by-ball commentary"
      className="rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.14)] overflow-hidden flex flex-col"
    >
      <div className="px-4 py-2.5 border-b border-[#e5dec9] flex flex-wrap items-center justify-between gap-2 bg-[#f6f2e8]">
        <div className="flex items-center gap-1.5" role="group" aria-label="Filter deliveries">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                filter === f.id
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          {ordered.length} {ordered.length === 1 ? 'ball' : 'balls'}
        </span>
      </div>

      {loading ? (
        <div className="py-14 text-center text-sm text-slate-500">Loading deliveries...</div>
      ) : ordered.length === 0 ? (
        <div className="py-14 text-center text-sm text-slate-500">
          {filter === 'all' ? 'Waiting for first ball...' : 'No matching deliveries yet.'}
        </div>
      ) : (
        <ul className="divide-y divide-[#efe8d6] max-h-[680px] overflow-y-auto feed-scroll">
          {ordered.map((ball, idx) => {
            const tag = getBallTag(ball);
            const showOverHeader = filter === 'all' && ball.legal && ball.ballInOver === 6;
            const overInfo = showOverHeader ? overTotals.get(`${ball.innings}-${ball.over}`) : null;
            const cleanCommentary =
              ball.aiCommentary && ball.aiCommentary.trim().length >= 16
                ? ball.aiCommentary.trim()
                : null;

            const isKeyEvent = ball.wicket || ball.runsOffBat >= 4 || (ball.legal && ball.ballInOver === 6);
            const fallbackSummary = ball.wicket
              ? `Wicket! ${ball.wicketType || 'OUT'}.`
              : ball.extraType !== 'NONE'
              ? `${ball.extraType.replace('_', ' ')}${ball.extraRuns > 0 ? ` (${ball.extraRuns})` : ''}.`
              : ball.runsOffBat === 0
              ? 'No run.'
              : `${ball.runsOffBat} ${ball.runsOffBat === 1 ? 'run' : 'runs'}.`;

            return (
              <li key={ball.seq}>
                {showOverHeader && overInfo && (
                  <div className="px-4 py-1.5 bg-[#f2ede0] border-b border-[#e5dec9] flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-600">
                      END OF OVER <strong className="text-slate-900">{ball.over}</strong> · Inn {ball.innings}
                    </span>
                    <span className="text-slate-700">
                      <strong className="text-amber-700">{overInfo.runs} runs</strong>
                      {overInfo.wickets > 0 && (
                        <span className="text-rose-600 ml-1.5">· {overInfo.wickets} wkt</span>
                      )}
                      <span className="text-slate-400 ml-2">| {overInfo.score}</span>
                    </span>
                  </div>
                )}

                <div
                  className={`px-4 py-3 transition ${
                    ball.wicket
                      ? 'bg-rose-50/55 hover:bg-rose-50/80'
                      : cleanCommentary
                      ? 'bg-[#fffaf0]/80 hover:bg-[#fff6e3]/90'
                      : 'hover:bg-[#f6f2e8]/65'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-14 shrink-0 text-center pt-0.5">
                      <p className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                        {ball.over - 1}.{ball.ballInOver}
                      </p>
                      <span
                        className={`mt-1 inline-flex items-center justify-center min-w-[2.1rem] h-6 px-1.5 rounded-lg font-mono text-xs font-extrabold ${tag.cls}`}
                      >
                        {tag.label}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-slate-900 font-semibold leading-snug">
                          {ball.bowler} to {ball.batsman}
                          {ball.wicket && ball.wicketType && (
                            <span className="ml-1.5 inline-block text-[11px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200 align-middle">
                              OUT · {ball.wicketType}
                            </span>
                          )}
                        </p>
                        <span className="font-mono text-xs text-slate-500 shrink-0 tabular-nums">
                          {ball.scoreRuns}/{ball.scoreWickets}
                        </span>
                      </div>

                      {cleanCommentary ? (
                        <div className="mt-1.5 rounded-lg bg-[#fff8e6] border border-amber-200/90 border-l-[3px] border-l-amber-500 px-2.5 py-1.5 flex items-start gap-2">
                          <span className="shrink-0 mt-0.5 inline-flex items-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white leading-none shadow-2xs">
                            AI
                          </span>
                          <p className="text-xs font-medium text-slate-800 leading-relaxed">
                            {cleanCommentary}
                          </p>
                        </div>
                      ) : idx < 2 && isKeyEvent ? (
                        <p className="mt-1 text-[11px] text-amber-700/80 flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                          Generating AI commentary...
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-slate-500">{fallbackSummary}</p>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
