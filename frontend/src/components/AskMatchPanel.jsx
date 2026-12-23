import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import KrikBot3D from './KrikBot3D';

const QUICK_PROMPTS = [
  'Who is the top scorer?',
  'What is the run rate?',
  'Runs needed to win?',
];

export default function AskMatchPanel({ matchId }) {
  const { user } = useAuth();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const askQuestion = async (rawQuestion) => {
    const q = rawQuestion.trim();
    if (!q) return;
    setQuestion(q);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    await askQuestion(question);
  };

  return (
    <section
      aria-label="Ask the Match"
      className="rounded-2xl bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden"
    >
      {/* Header featuring interactive 3D Krik Bot inside a sleek slate frame */}
      <div className="px-4 pt-3.5 pb-3 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/80">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#0f172a] to-[#1e293b] border border-slate-300/60 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
            <KrikBot3D thinking={loading} size={48} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-slate-900 leading-tight">
              Ask Krik Bot
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              Verified match stats only
            </p>
          </div>
        </div>
      </div>

      <div className="p-4">
        {!user ? (
          <p className="text-xs text-slate-500 py-1">
            <Link to="/login" className="text-orange-600 hover:underline font-medium">Log in</Link> to ask match stats.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => askQuestion(prompt)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700 hover:border-orange-400 hover:text-orange-700 hover:bg-orange-50 disabled:opacity-50 transition"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => { setQuestion(e.target.value); if (error) setError(null); }}
                maxLength={500}
                placeholder="Ask about this match..."
                aria-label="Ask a question about the match"
                className="flex-1 rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="px-4 py-2 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 disabled:opacity-50 transition shrink-0"
              >
                {loading ? '...' : 'Ask'}
              </button>
            </form>
          </>
        )}

        {loading && (
          <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-orange-50 border border-orange-200 px-3 py-2.5 text-xs text-orange-800">
            <img src="/krik-bot.png" alt="" className="h-5 w-5 object-contain animate-bounce" />
            Checking live scorecard data...
          </div>
        )}

        {answer && !loading && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-200 p-3">
            <img src="/krik-bot.png" alt="" className="h-6 w-6 object-contain shrink-0 mt-0.5" />
            <p className="text-sm text-slate-800 leading-relaxed">{answer}</p>
          </div>
        )}

        {error && <p role="alert" className="mt-2 text-xs text-rose-600">{error}</p>}
      </div>
    </section>
  );
}
