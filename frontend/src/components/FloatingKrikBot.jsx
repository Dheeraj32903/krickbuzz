import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import KrikBot3D from './KrikBot3D';

function formatMessageText(text) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function FloatingKrikBot({ matchId, hasBottomNav = true }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'bot',
      text: 'Hi! Ask me anything about live scores, top scorers, run rate, wickets, or the target.',
      streaming: false,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const streamTimerRef = useRef(null);
  const sessionGenRef = useRef(0);

  useEffect(() => {
    sessionGenRef.current += 1;
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setMessages([
      {
        id: 'welcome',
        role: 'bot',
        text: 'Hi! Ask me anything about live scores, top scorers, run rate, wickets, or the target.',
        streaming: false,
      },
    ]);
    setQuestion('');
    setLoading(false);
    setError(null);
  }, [user?.id, matchId]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (user) setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open, messages, loading, user]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && open) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    };
  }, []);

  const streamBotReply = (fullAnswer) => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    const botId = `b-${Date.now()}`;
    const tokens = fullAnswer.split(/(\s+)/);
    let idx = 0;

    setMessages((prev) => [
      ...prev,
      { id: botId, role: 'bot', text: '', fullText: fullAnswer, streaming: true },
    ]);

    streamTimerRef.current = setInterval(() => {
      idx = Math.min(idx + 2, tokens.length);
      const nextText = tokens.slice(0, idx).join('');
      const done = idx >= tokens.length;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId ? { ...m, text: nextText, streaming: !done } : m
        )
      );

      if (done) {
        clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
      }
    }, 65);
  };

  const askQuestion = async (rawQuestion) => {
    const q = rawQuestion.trim();
    if (!q || loading) return;
    const gen = sessionGenRef.current;
    setError(null);
    setQuestion('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: q }]);
    setLoading(true);
    try {
      const res = await api.post(`/api/matches/${matchId}/ask`, { question: q });
      if (gen !== sessionGenRef.current) return;
      setLoading(false);
      streamBotReply(res.data.answer || 'No answer available right now.');
    } catch (err) {
      if (gen !== sessionGenRef.current) return;
      setLoading(false);
      setError(getApiErrorMessage(err));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await askQuestion(question);
  };

  const handleCopy = (id, text) => {
    if (!navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedId(id);
        setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
      })
      .catch(() => {});
  };

  return (
    <>
      {/* Chat Popup Window */}
      {open && (
        <div
          role="dialog"
          aria-label="Krik Bot chat"
          className={`fixed z-50 left-3 right-3 sm:left-auto sm:right-5 sm:w-[375px] lg:bottom-24 lg:right-6 rounded-3xl bg-[#fdfbf6] border border-[#e5dec9] shadow-[0_22px_55px_-12px_rgba(30,24,10,0.24)] overflow-hidden flex flex-col max-h-[70vh] sm:max-h-[510px] ${
            hasBottomNav ? 'bottom-[156px]' : 'bottom-24'
          }`}
        >
          {/* Navbar-Matched Golden-Orange Header */}
          <div className="px-4 py-3 bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-between gap-3 shrink-0 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-10 w-10 rounded-full bg-white/90 border border-white flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                <KrikBot3D thinking={loading} size={40} />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold leading-tight tracking-tight text-white">Krik Bot</h2>
                <p className="text-[11px] text-amber-50 font-medium truncate flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  Live match AI assistant
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Krik Bot"
              className="h-8 w-8 rounded-full flex items-center justify-center text-amber-50 hover:text-white hover:bg-white/20 transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {!user ? (
            /* Logged-out state inside popup */
            <div className="p-6 text-center flex flex-col items-center gap-3 bg-[#f6f2e8]">
              <div className="h-20 w-20 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-white flex items-center justify-center shadow-md overflow-hidden">
                <KrikBot3D thinking={false} size={76} />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Log in to chat with Krik Bot
                </h3>
                <p className="text-xs text-slate-600 mt-1 max-w-[240px]">
                  Ask live scores, top scorers, wickets, and run rates grounded in verified match data.
                </p>
              </div>
              <div className="flex items-center gap-2 w-full mt-1">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 py-2.5 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-white text-sm font-semibold transition text-center shadow-sm"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setOpen(false)}
                  className="flex-1 py-2.5 rounded-full border border-[#dfd5bd] bg-[#fdfbf6] text-slate-800 text-sm font-semibold hover:bg-[#eee8d8] transition text-center"
                >
                  Sign up
                </Link>
              </div>
            </div>
          ) : (
            /* Authenticated ChatGPT-style Chat UI */
            <>
              <div className="flex-1 overflow-y-auto feed-scroll px-3.5 py-4 space-y-4 bg-[#f6f2e8] min-h-[230px]">
                {messages.map((m) =>
                  m.role === 'user' ? (
                    <div key={m.id} className="flex justify-end">
                      <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-gradient-to-br from-amber-400 to-amber-600 text-white px-3.5 py-2 text-[13px] font-medium leading-relaxed shadow-xs">
                        {m.text}
                      </div>
                    </div>
                  ) : (
                    <div key={m.id} className="flex items-start gap-2.5 group">
                      <span className="h-7 w-7 rounded-full bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
                        <img src="/krik-bot.png" alt="" className="h-5 w-5 object-contain" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] leading-[1.6] text-slate-800 whitespace-pre-wrap">
                          {formatMessageText(m.text)}
                          {m.streaming && (
                            <span
                              aria-hidden="true"
                              className="inline-block w-1.5 h-3.5 ml-1 align-middle bg-amber-500 rounded-xs animate-pulse"
                            />
                          )}
                        </div>
                        {!m.streaming && m.id !== 'welcome' && m.text && (
                          <button
                            type="button"
                            onClick={() => handleCopy(m.id, m.text)}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-amber-600 transition opacity-80 group-hover:opacity-100"
                          >
                            {copiedId === m.id ? 'Copied' : 'Copy'}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                )}

                {loading && (
                  <div className="flex items-start gap-2.5">
                    <span className="h-7 w-7 rounded-full bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0 overflow-hidden">
                      <img src="/krik-bot.png" alt="" className="h-5 w-5 object-contain" />
                    </span>
                    <div className="flex items-center gap-2 py-1.5 text-xs text-amber-600 font-medium">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-ping" />
                      <span>Thinking...</span>
                    </div>
                  </div>
                )}

                {error && (
                  <p role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {error}
                  </p>
                )}

                <div ref={endRef} />
              </div>

              {/* Clean Single-Border Message Input */}
              <form onSubmit={handleSubmit} className="px-3 py-2.5 bg-[#fdfbf6] border-t border-[#e5dec9] flex items-center gap-2 shrink-0">
                <input
                  ref={inputRef}
                  type="text"
                  value={question}
                  onChange={(e) => { setQuestion(e.target.value); if (error) setError(null); }}
                  maxLength={500}
                  placeholder="Ask about this match..."
                  aria-label="Ask Krik Bot a question"
                  className="flex-1 rounded-full bg-[#f6f2e8] border border-[#dfd5bd] px-4 py-2 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-amber-500 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 transition"
                />
                <button
                  type="submit"
                  disabled={loading || !question.trim()}
                  aria-label="Send question"
                  className="h-9 w-9 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center hover:from-amber-500 hover:to-amber-700 disabled:opacity-40 transition shrink-0 shadow-xs"
                >
                  <svg className="w-4 h-4 translate-x-[0.5px]" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                  </svg>
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Round Floating Bot Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close Krik Bot' : 'Open Krik Bot'}
        aria-expanded={open}
        className={`fixed z-50 right-4 lg:bottom-6 lg:right-6 h-14 w-14 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 border-2 border-white shadow-[0_10px_28px_rgba(217,119,6,0.34)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform ${
          hasBottomNav ? 'bottom-[94px]' : 'bottom-5'
        }`}
      >
        {open ? (
          <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <img src="/krik-bot.png" alt="Krik Bot" className="h-10 w-10 object-contain" />
        )}
      </button>
    </>
  );
}
