import { useMemo } from 'react';
import TeamFlag from './TeamFlag';

function badgeLabel(ball) {
  if (ball.wicket) return { text: 'W', cls: 'bg-rose-600 text-white' };
  if (ball.extraType === 'WIDE') return { text: `${ball.extraRuns}wd`, cls: 'bg-sky-50 text-sky-700 border border-sky-200' };
  if (ball.extraType === 'NO_BALL') return { text: `${ball.extraRuns}nb`, cls: 'bg-sky-50 text-sky-700 border border-sky-200' };
  if (ball.extraType === 'LEG_BYE') return { text: `${ball.extraRuns}lb`, cls: 'bg-slate-100 text-slate-700 border border-slate-300' };
  if (ball.extraType === 'BYE') return { text: `${ball.extraRuns}b`, cls: 'bg-slate-100 text-slate-700 border border-slate-300' };
  if (ball.runsOffBat === 6) return { text: '6', cls: 'bg-amber-600 text-white' };
  if (ball.runsOffBat === 4) return { text: '4', cls: 'bg-sky-600 text-white' };
  if (ball.runsOffBat === 0) return { text: '•', cls: 'bg-slate-100 text-slate-500 border border-slate-200' };
  return { text: String(ball.runsOffBat), cls: 'bg-white text-slate-900 border border-slate-300' };
}

export default function ScoreboardHeader({ match, balls, wsStatus, onReconnect }) {
  const isCompleted = match.status === 'COMPLETED';
  const currentOverBalls = balls.filter(
    (b) => b.innings === match.currentInnings && b.over === match.currentOverNumber
  );

  const inn1Summary = useMemo(() => {
    const inn1Balls = balls.filter((b) => b.innings === 1);
    if (inn1Balls.length === 0) return null;
    const last = inn1Balls[inn1Balls.length - 1];
    return { runs: last.scoreRuns, wickets: last.scoreWickets, overs: last.scoreOvers };
  }, [balls]);

  const teamABatting = match.battingTeam === match.teamA;
  const teamBBatting = match.battingTeam === match.teamB;

  const teamAScore = teamABatting
    ? { runs: match.runs, wickets: match.wickets, overs: match.overs }
    : match.currentInnings === 2 && inn1Summary && !teamABatting
    ? inn1Summary
    : null;
  const teamBScore = teamBBatting
    ? { runs: match.runs, wickets: match.wickets, overs: match.overs }
    : match.currentInnings === 2 && inn1Summary && !teamBBatting && teamABatting
    ? inn1Summary
    : null;

  const teamAWon = isCompleted && match.result?.toLowerCase().startsWith(match.teamA.toLowerCase());
  const teamBWon = isCompleted && match.result?.toLowerCase().startsWith(match.teamB.toLowerCase());

  const runsNeeded =
    match.currentInnings === 2 && match.targetRuns
      ? Math.max(0, match.targetRuns - match.runs)
      : null;
  const ballsRemaining =
    match.currentInnings === 2
      ? Math.max(0, (match.oversLimit || 20) * 6 - (match.legalBalls || 0))
      : null;
  const requiredRate =
    runsNeeded !== null && ballsRemaining > 0
      ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
      : null;

  const statusText =
    isCompleted && match.result
      ? match.result
      : runsNeeded !== null
      ? `${match.battingTeam} need ${runsNeeded} run${runsNeeded === 1 ? '' : 's'} in ${ballsRemaining} ball${ballsRemaining === 1 ? '' : 's'} · Target ${match.targetRuns}`
      : `Innings ${match.currentInnings} of 2 · ${match.oversLimit} overs`;

  return (
    <section
      aria-label="Live match scoreboard"
      className="rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.14)] p-4 sm:p-5"
    >
      {/* Meta row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#e5dec9]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider shrink-0 ${
              isCompleted ? 'text-slate-500' : 'text-rose-600'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isCompleted ? 'bg-slate-400' : 'bg-rose-500 animate-pulse'
              }`}
            />
            {match.status}
          </span>
          <span className="text-slate-300">·</span>
          <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
            {match.title}
          </h1>
        </div>

        {wsStatus !== 'live' && (
          <div className="flex items-center gap-2 shrink-0">
            <span
              role="status"
              aria-live="polite"
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                wsStatus === 'disconnected'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-sky-50 text-sky-700 border-sky-200'
              }`}
            >
              {wsStatus === 'disconnected' ? 'Offline' : 'Reconnecting'}
            </span>
            {wsStatus === 'disconnected' && (
              <button
                type="button"
                onClick={onReconnect}
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-amber-600 text-white hover:bg-amber-700 transition"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </div>

      {/* Side-by-side team scores with real country flags */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          { name: match.teamA, score: teamAScore, batting: teamABatting, won: teamAWon, innLabel: '1st Innings' },
          { name: match.teamB, score: teamBScore, batting: teamBBatting, won: teamBWon, innLabel: '2nd Innings' },
        ].map((t) => {
          const highlighted = isCompleted ? t.won : t.batting;
          return (
            <div
              key={t.name}
              className={`rounded-2xl px-4 py-3.5 flex items-center justify-between border transition ${
                highlighted
                  ? 'bg-[#fff8e6] border-amber-300/90'
                  : 'bg-[#f6f2e8] border-[#e5dec9]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <TeamFlag team={t.name} size="lg" />
                <div className="min-w-0">
                  <p className="font-display font-bold text-base text-slate-900 flex items-center gap-2 truncate">
                    {t.name}
                    {!isCompleted && t.batting && (
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" title="Currently batting" />
                    )}
                    {isCompleted && t.won && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-600 text-white">
                        Won
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isCompleted
                      ? t.score
                        ? t.innLabel
                        : 'Yet to bat'
                      : t.batting
                      ? 'Batting'
                      : t.score
                      ? '1st Innings'
                      : 'Yet to bat'}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p
                  className={`font-display text-2xl sm:text-3xl font-extrabold tabular-nums leading-none ${
                    highlighted ? 'text-amber-700' : 'text-slate-900'
                  }`}
                >
                  {t.score ? `${t.score.runs}/${t.score.wickets}` : '—'}
                </p>
                <p className="font-mono text-[11px] text-slate-500 mt-1">
                  {t.score ? `${t.score.overs} ov` : ''}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Status + run rate row */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
        <span className="font-semibold text-amber-700">{statusText}</span>
        <div className="flex items-center gap-4 font-mono">
          <span>
            <span className="text-slate-700 font-semibold mr-1">CRR</span>
            <strong className="text-slate-900">{Number(match.runRate || 0).toFixed(2)}</strong>
          </span>
          {!isCompleted && requiredRate !== null && (
            <span>
              <span className="text-slate-700 font-semibold mr-1">RRR</span>
              <strong className="text-amber-700">{requiredRate}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Current crease & last over pills */}
      <div className="mt-3 pt-3 border-t border-[#e5dec9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
          {isCompleted ? (
            <span className="text-slate-700 font-medium">
              Target <strong className="text-slate-900 font-mono">{match.targetRuns || '—'}</strong>
            </span>
          ) : (
            <>
              {match.striker && (
                <span><span className="text-slate-700 font-semibold">Bat:</span> <strong className="text-slate-900">{match.striker}*</strong></span>
              )}
              {match.nonStriker && (
                <span><strong className="text-slate-800">{match.nonStriker}</strong></span>
              )}
              {match.currentBowler && (
                <span><span className="text-slate-700 font-semibold">Bowl:</span> <strong className="text-sky-700">{match.currentBowler}</strong></span>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-700 mr-1 font-mono">
            {isCompleted ? `Last Ov (${match.currentOverNumber}):` : `Ov ${match.currentOverNumber}:`}
          </span>
          {currentOverBalls.length === 0 ? (
            <span className="text-[11px] text-slate-400">—</span>
          ) : (
            currentOverBalls.map((b) => {
              const badge = badgeLabel(b);
              return (
                <span
                  key={b.seq}
                  className={`inline-flex items-center justify-center min-w-[1.85rem] h-7 px-1.5 rounded-lg font-mono text-xs font-extrabold ${badge.cls}`}
                  title={`#${b.seq}: ${b.bowler} to ${b.batsman}`}
                >
                  {badge.text}
                </span>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
