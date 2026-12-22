import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AskMatchPanel({ matchId }) {
  const { user } = useAuth();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleAsk = async (e) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setError(null);
    setAnswer('');
    setLoading(true);
    try {
      const res = await api.post(`/api/matches/${matchId}/ask`, { question: q });
      setAnswer(res.data.answer);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-label="Ask the Match AI assistant" className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-semibold text-base text-white">Ask the Match (AI)</h2>
        <span className="text-[11px] text-pitch-500">DB-grounded</span>
      </div>

      {!user ? (
        <p className="text-sm text-slate-400 py-2">
          <Link to="/login" className="text-pitch-500 hover:underline font-medium">Log in</Link> to ask AI questions about live stats.
        </p>
      ) : (
        <form onSubmit={handleAsk} className="space-y-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={500}
            placeholder="e.g. Who is the top scorer? How many sixes?"
            aria-label="Ask a question about the match"
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-500"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="w-full py-2 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-500 disabled:opacity-50 transition"
          >
            {loading ? 'Thinking...' : 'Ask AI'}
          </button>
        </form>
      )}

      {answer && (
        <div className="mt-3 rounded-xl bg-sky-500/10 border border-sky-500/30 p-3 text-sm text-sky-100">
          {answer}
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-rose-400">{error}</p>}
    </section>
  );
}
