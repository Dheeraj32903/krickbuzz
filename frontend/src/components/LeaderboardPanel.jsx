export default function LeaderboardPanel({ entries, loading }) {
  return (
    <section aria-label="Prediction leaderboard" className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
      <h2 className="font-semibold text-base text-white mb-3">Leaderboard</h2>
      {loading ? (
        <p className="text-sm text-slate-400 py-4 text-center">Loading rankings...</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-slate-400 py-4 text-center">No scored predictions yet. Predict an over to climb the board!</p>
      ) : (
        <ol className="space-y-2">
          {entries.map((entry) => (
            <li
              key={entry.userId}
              className="flex items-center justify-between rounded-xl bg-slate-950/70 border border-slate-800/80 px-3 py-2 text-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  entry.rank === 1 ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}>
                  {entry.rank}
                </span>
                <span className="truncate font-medium text-white">{entry.name}</span>
              </div>
              <span className="font-bold text-pitch-500 tabular-nums">{entry.points} pts</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
