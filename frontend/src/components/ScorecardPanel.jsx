import { useMemo, useState } from 'react';

function computeInningsCard(balls, inningsNum, match) {
  const list = balls.filter((b) => b.innings === inningsNum);
  const battingTeam = inningsNum === 1 ? match.teamA : match.teamB;
  const bowlingTeam = inningsNum === 1 ? match.teamB : match.teamA;

  const battersMap = new Map();
  const bowlersMap = new Map();
  let extrasTotal = 0;
  let wides = 0;
  let noBalls = 0;
  let byes = 0;
  let legByes = 0;
  let totalRuns = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const b of list) {
    totalRuns += b.totalRuns || 0;
    if (b.legal) legalBalls += 1;
    if (b.wicket) wickets += 1;
    if (b.extraRuns) {
      extrasTotal += b.extraRuns;
      if (b.extraType === 'WIDE') wides += b.extraRuns;
      else if (b.extraType === 'NO_BALL') noBalls += b.extraRuns;
      else if (b.extraType === 'BYE') byes += b.extraRuns;
      else legByes += b.extraRuns;
    }

    if (!battersMap.has(b.batsman)) {
      battersMap.set(b.batsman, { name: b.batsman, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, dismissal: 'not out' });
    }
    const bat = battersMap.get(b.batsman);
    bat.runs += b.runsOffBat || 0;
    if (b.extraType !== 'WIDE') bat.balls += 1;
    if (b.runsOffBat === 4) bat.fours += 1;
    if (b.runsOffBat === 6) bat.sixes += 1;
    if (b.wicket) {
      bat.out = true;
      const wType = (b.wicketType || 'out').toLowerCase();
      bat.dismissal = wType === 'run out' ? 'run out' : `${wType} b ${b.bowler}`;
    }

    if (b.nonStriker && !battersMap.has(b.nonStriker)) {
      battersMap.set(b.nonStriker, { name: b.nonStriker, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, dismissal: 'not out' });
    }

    if (!bowlersMap.has(b.bowler)) {
      bowlersMap.set(b.bowler, { name: b.bowler, legalBalls: 0, runs: 0, wickets: 0 });
    }
    const bowl = bowlersMap.get(b.bowler);
    if (b.legal) bowl.legalBalls += 1;
    if (b.extraType !== 'BYE' && b.extraType !== 'LEG_BYE') {
      bowl.runs += (b.runsOffBat || 0) + (b.extraRuns || 0);
    }
    if (b.wicket && (b.wicketType || '').toLowerCase() !== 'run out') bowl.wickets += 1;
  }

  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
  const runRate = legalBalls > 0 ? ((totalRuns * 6) / legalBalls).toFixed(2) : '0.00';

  return {
    inningsNum,
    battingTeam,
    bowlingTeam,
    totalRuns,
    wickets,
    overs,
    runRate,
    extrasTotal,
    extrasDetail: [
      wides ? `wd ${wides}` : '',
      noBalls ? `nb ${noBalls}` : '',
      byes ? `b ${byes}` : '',
      legByes ? `lb ${legByes}` : '',
    ]
      .filter(Boolean)
      .join(', '),
    batters: Array.from(battersMap.values()),
    bowlers: Array.from(bowlersMap.values()),
  };
}

export default function ScorecardPanel({ match, balls }) {
  const availableInnings = useMemo(() => {
    const set = new Set(balls.map((b) => b.innings));
    return set.size === 0 ? [match.currentInnings] : Array.from(set).sort((a, b) => a - b);
  }, [balls, match.currentInnings]);

  const [selectedInnings, setSelectedInnings] = useState(match.currentInnings);
  const activeInnings = availableInnings.includes(selectedInnings)
    ? selectedInnings
    : availableInnings[availableInnings.length - 1];

  const card = useMemo(() => computeInningsCard(balls, activeInnings, match), [balls, activeInnings, match]);

  return (
    <div className="space-y-4">
      {availableInnings.length > 1 && (
        <div className="flex gap-2">
          {availableInnings.map((inn) => (
            <button
              key={inn}
              type="button"
              onClick={() => setSelectedInnings(inn)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                inn === activeInnings
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              {inn === 1 ? match.teamA : match.teamB} Inn
            </button>
          ))}
        </div>
      )}

      <section aria-label="Batting scorecard" className="rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.14)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e5dec9] bg-[#f6f2e8] flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-slate-900">Batting · {card.battingTeam}</h2>
          <span className="font-mono text-xs font-semibold text-slate-700">{card.totalRuns}/{card.wickets} ({card.overs})</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider font-semibold text-slate-700 border-b border-[#e5dec9]">
                <th className="py-2 pl-4 pr-2 font-semibold">Batter</th>
                <th className="py-2 px-2 text-right font-semibold">R</th>
                <th className="py-2 px-2 text-right font-semibold">B</th>
                <th className="py-2 px-2 text-right font-semibold">4s</th>
                <th className="py-2 px-2 text-right font-semibold">6s</th>
                <th className="py-2 pl-2 pr-4 text-right font-semibold">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {card.batters.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400 text-xs">No balls bowled yet.</td></tr>
              ) : card.batters.map((bat) => {
                const isStriker = activeInnings === match.currentInnings && match.status !== 'COMPLETED' && bat.name === match.striker && !bat.out;
                const sr = bat.balls > 0 ? Math.round((bat.runs / bat.balls) * 100) : 0;
                return (
                  <tr key={bat.name} className="hover:bg-slate-50">
                    <td className="py-2.5 pl-4 pr-2">
                      <p className="font-semibold text-slate-900 leading-tight">
                        {bat.name}{isStriker && <span className="ml-0.5 text-amber-600">*</span>}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{bat.dismissal}</p>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900 tabular-nums">{bat.runs}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-500 tabular-nums">{bat.balls}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-500 tabular-nums">{bat.fours}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-500 tabular-nums">{bat.sixes}</td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-mono text-slate-700 tabular-nums">{sr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 bg-[#f6f2e8] border-t border-[#e5dec9] flex items-center justify-between text-xs font-medium text-slate-700">
          <span>Extras</span>
          <span className="font-mono text-slate-800">{card.extrasTotal} {card.extrasDetail ? `(${card.extrasDetail})` : ''}</span>
        </div>
        <div className="px-4 py-2.5 bg-[#fff8e6] border-t border-[#e5dec9] flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-800">Total</span>
          <span className="font-mono text-amber-700">{card.totalRuns}/{card.wickets} · {card.overs} ov · RR {card.runRate}</span>
        </div>
      </section>

      <section aria-label="Bowling scorecard" className="rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.14)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e5dec9] bg-[#f6f2e8]">
          <h2 className="font-display text-sm font-semibold text-slate-900">Bowling · {card.bowlingTeam}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider font-semibold text-slate-700 border-b border-[#e5dec9]">
                <th className="py-2 pl-4 pr-2 font-semibold">Bowler</th>
                <th className="py-2 px-2 text-right font-semibold">O</th>
                <th className="py-2 px-2 text-right font-semibold">R</th>
                <th className="py-2 px-2 text-right font-semibold">W</th>
                <th className="py-2 pl-2 pr-4 text-right font-semibold">ECO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {card.bowlers.length === 0 ? (
                <tr><td colSpan={5} className="py-6 text-center text-slate-400 text-xs">No bowling figures yet.</td></tr>
              ) : card.bowlers.map((bowl) => {
                const oversStr = `${Math.floor(bowl.legalBalls / 6)}.${bowl.legalBalls % 6}`;
                const eco = bowl.legalBalls > 0 ? ((bowl.runs * 6) / bowl.legalBalls).toFixed(2) : '0.00';
                return (
                  <tr key={bowl.name} className="hover:bg-slate-50">
                    <td className="py-2.5 pl-4 pr-2 font-semibold text-slate-900">
                      {bowl.name}
                      {activeInnings === match.currentInnings && match.status !== 'COMPLETED' && bowl.name === match.currentBowler && (
                        <span className="ml-1.5 text-[10px] font-semibold text-sky-600">• bowling</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-500 tabular-nums">{oversStr}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-700 tabular-nums">{bowl.runs}</td>
                    <td className="py-2.5 px-2 text-right font-mono font-bold text-rose-600 tabular-nums">{bowl.wickets}</td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-mono text-slate-700 tabular-nums">{eco}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
