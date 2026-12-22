function badgeLabel(ball) {
  if (ball.wicket) return { text: 'W', cls: 'bg-rose-600 text-white' };
  if (ball.extraType === 'WIDE') return { text: `${ball.extraRuns}WD`, cls: 'bg-amber-500/20 text-amber-300 border border-amber-500/40' };
  if (ball.extraType === 'NO_BALL') return { text: `${ball.extraRuns}NB`, cls: 'bg-amber-500/20 text-amber-300 border border-amber-500/40' };
  if (ball.extraType === 'LEG_BYE' || ball.extraType === 'BYE') return { text: `${ball.extraRuns}LB`, cls: 'bg-slate-700 text-slate-200' };
  if (ball.runsOffBat === 6) return { text: '6', cls: 'bg-pitch-600 text-white' };
  if (ball.runsOffBat === 4) return { text: '4', cls: 'bg-sky-600 text-white' };
  if (ball.runsOffBat === 0) return { text: '•', cls: 'bg-slate-800 text-slate-400' };
  return { text: String(ball.runsOffBat), cls: 'bg-slate-700 text-slate-100' };
}

export default function ScoreboardHeader({ match, balls, wsStatus, onDisconnect, onReconnect }) {
  const currentOverBalls = balls.filter(
    (b) => b.innings === match.currentInnings && b.over === match.currentOverNumber
  );

  const statusStyles = {
    live: 'bg-pitch-500/15 text-pitch-100 border-pitch-500/40',
    reconnecting: 'bg-amber-500/15 text-amber-200 border-amber-500/40',
    connecting: 'bg-slate-700/60 text-slate-200 border-slate-600',
    disconnected: 'bg-rose-500/15 text-rose-200 border-rose-500/40',
  };

  return (
    <section
      aria-label="Live match scoreboard"
      className="rounded-2xl bg-gradient-to-br from-slate-900 via-stadium-800 to-slate-900 border border-slate-800 p-4 sm:p-6 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-pitch-500 font-semibold">
            {match.title}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            Innings {match.currentInnings} of 2 · {match.oversLimit}-over match
            {match.targetRuns ? ` · Target ${match.targetRuns}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${statusStyles[wsStatus] || statusStyles.connecting}`}
          >
            <span className={`h-2 w-2 rounded-full ${wsStatus === 'live' ? 'bg-pitch-500 animate-pulse' : wsStatus === 'disconnected' ? 'bg-rose-500' : 'bg-amber-400'}`} />
            {wsStatus === 'live' ? 'WS Live' : wsStatus === 'disconnected' ? 'Offline' : 'Reconnecting...'}
          </span>
          {wsStatus === 'disconnected' ? (
            <button type="button" onClick={onReconnect} className="text-xs px-2.5 py-1 rounded-lg bg-pitch-600 text-white hover:bg-pitch-500 transition">
              Reconnect &amp; Recover
            </button>
          ) : (
            <button type="button" onClick={onDisconnect} className="text-xs px-2.5 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition" title="Simulate network drop to test seq recovery">
              Test Disconnect
            </button>
          )}
        </div>
      </div>

      {match.status === 'COMPLETED' && match.result && (
        <div className="mb-4 rounded-xl bg-amber-500/15 border border-amber-500/40 px-4 py-2 text-sm text-amber-200 font-semibold">
          Match Completed: {match.result}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-400 font-medium">
            {match.battingTeam} <span className="text-slate-600">vs</span> {match.bowlingTeam}
          </p>
          <div className="flex items-baseline gap-3 mt-1">
            <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white tabular-nums">
              {match.runs}/{match.wickets}
            </span>
            <span className="text-lg sm:text-xl text-slate-300 tabular-nums">
              ({match.overs} ov)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider">CRR</p>
            <p className="text-xl font-bold text-pitch-500 tabular-nums">{Number(match.runRate || 0).toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider">Latest Seq</p>
            <p className="text-xl font-bold text-slate-200 tabular-nums">#{match.latestSeq}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-400 mr-1">
          Over {match.currentOverNumber}:
        </span>
        {currentOverBalls.length === 0 ? (
          <span className="text-xs text-slate-500">Waiting for first ball...</span>
        ) : (
          currentOverBalls.map((b) => {
            const badge = badgeLabel(b);
            return (
              <span
                key={b.seq}
                className={`inline-flex items-center justify-center min-w-[2rem] h-8 px-2 rounded-full text-xs font-bold ${badge.cls}`}
                title={`Seq #${b.seq}: ${b.bowler} to ${b.batsman}`}
              >
                {badge.text}
              </span>
            );
          })
        )}
      </div>
    </section>
  );
}
