export default function LeaderboardPanel({ entries, loading }) {
  return (
    <section aria-label="Leaderboard" className="rounded-2xl bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4">
      <h2 className="font-display text-sm font-semibold text-slate-900 mb-3">Leaderboard</h2>
      {loading ? (
        <p className="text-xs text-slate-500 py-3 text-center">Loading...</p>
      ) : entries.length === 0 ? (
        <p className="text-xs text-slate-500 py-3 text-center">No scores yet.</p>
      ) : (
        <ol className="space-y-1.5">
          {entries.map((entry) => (
            <li key={entry.userId} className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-mono font-bold ${
                  entry.rank === 1 ? 'bg-orange-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {entry.rank}
                </span>
                <span className="truncate font-medium text-slate-900">{entry.name}</span>
              </div>
              <span className="font-mono text-xs font-bold text-orange-700 tabular-nums">{entry.points} pts</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
