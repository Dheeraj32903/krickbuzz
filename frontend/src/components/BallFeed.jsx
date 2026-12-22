function getBallTag(ball) {
  if (ball.wicket) return { label: 'WICKET', cls: 'bg-rose-600 text-white' };
  if (ball.extraType !== 'NONE') return { label: `${ball.extraType} +${ball.extraRuns}`, cls: 'bg-amber-500/20 text-amber-300 border border-amber-500/40' };
  if (ball.runsOffBat === 6) return { label: 'SIX', cls: 'bg-pitch-600 text-white' };
  if (ball.runsOffBat === 4) return { label: 'FOUR', cls: 'bg-sky-600 text-white' };
  if (ball.runsOffBat === 0) return { label: 'DOT', cls: 'bg-slate-800 text-slate-300' };
  return { label: `${ball.runsOffBat} RUN${ball.runsOffBat > 1 ? 'S' : ''}`, cls: 'bg-slate-700 text-slate-100' };
}

export default function BallFeed({ balls, loading }) {
  const ordered = [...balls].sort((a, b) => b.seq - a.seq);

  return (
    <section aria-label="Ball-by-ball commentary feed" className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-base text-white">Ball-by-Ball &amp; AI Commentary</h2>
        <span className="text-xs text-slate-400">{ordered.length} balls</span>
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-400">Loading match deliveries...</div>
      ) : ordered.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">No balls bowled yet. Live updates will appear here automatically.</div>
      ) : (
        <ul className="space-y-2.5 max-h-[520px] overflow-y-auto feed-scroll pr-1">
          {ordered.map((ball) => {
            const tag = getBallTag(ball);
            return (
              <li key={ball.seq} className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-300">
                      Ov {ball.over}.{ball.ballInOver}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-500 font-mono">#{ball.seq}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${tag.cls}`}>
                      {tag.label}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-300 tabular-nums">
                    {ball.scoreRuns}/{ball.scoreWickets} ({ball.scoreOvers})
                  </span>
                </div>
                <p className="text-sm text-slate-200">
                  <span className="font-medium text-white">{ball.bowler}</span> to{' '}
                  <span className="font-medium text-white">{ball.batsman}</span>
                  {ball.wicket && ball.wicketType ? ` - ${ball.wicketType}!` : ''}
                </p>
                {ball.aiCommentary ? (
                  <p className="mt-1.5 text-xs text-pitch-100/90 bg-pitch-500/10 border border-pitch-500/20 rounded-lg px-2.5 py-1.5">
                    {ball.aiCommentary}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-500 italic">Generating AI commentary...</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
