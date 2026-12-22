import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ChatPanel({ matchId, messages }) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setError(null);
    setSending(true);
    try {
      await api.post(`/api/matches/${matchId}/chat`, { text: trimmed });
      setText('');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <section aria-label="Live fan chat" className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-base text-white">Fan Chat</h2>
        <span className="text-[11px] text-slate-400">AI moderated · 5 msgs / 10s</span>
      </div>

      <div className="h-56 overflow-y-auto feed-scroll space-y-2 pr-1 mb-3">
        {messages.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">No messages yet. Start the banter!</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="rounded-xl bg-slate-950/70 border border-slate-800/80 px-3 py-2 text-sm">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="font-semibold text-pitch-500 text-xs">{m.userName}</span>
                {m.userRole === 'ADMIN' && (
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-1.5 rounded">ADMIN</span>
                )}
              </div>
              <p className="text-slate-200 break-words">{m.text}</p>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {!user ? (
        <p className="text-xs text-slate-400 text-center py-2">
          <Link to="/login" className="text-pitch-500 hover:underline font-medium">Log in</Link> to join the fan chat.
        </p>
      ) : (
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Say something about the match..."
            aria-label="Chat message"
            className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-500"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="px-4 py-2 rounded-xl bg-pitch-600 text-white text-sm font-medium hover:bg-pitch-500 disabled:opacity-50 transition"
          >
            {sending ? '...' : 'Send'}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-rose-400">{error}</p>}
    </section>
  );
}
