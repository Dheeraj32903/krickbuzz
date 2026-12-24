export default function LeaderboardPanel({ entries, loading }) {
  return (
    <section aria-label="Leaderboard" className="rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_14px_40px_-14px_rgba(30,24,10,0.14)] p-4">
      <h2 className="font-display text-sm font-semibold text-slate-900 mb-3">Leaderboard</h2>
      {loading ? (
        <p className="text-xs text-slate-500 py-3 text-center">Loading...</p>
      ) : entries.length === 0 ? (
        <p className="text-xs text-slate-500 py-3 text-center">No scores yet.</p>
      ) : (
        <ol className="space-y-1.5">
          {entries.map((entry) => (
            <li key={entry.userId} className="flex items-center justify-between rounded-xl bg-[#f6f2e8] border border-[#e5dec9] px-3 py-2 text-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-mono font-bold ${
                  entry.rank === 1 ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {entry.rank}
                </span>
                <span className="truncate font-medium text-slate-900">{entry.name}</span>
              </div>
              <span className="font-mono text-xs font-bold text-amber-700 tabular-nums">{entry.points} pts</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
