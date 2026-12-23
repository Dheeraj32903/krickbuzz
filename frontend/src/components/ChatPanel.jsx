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
    <section aria-label="Fan chat" className="rounded-2xl bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-sm font-semibold text-slate-900">Fan Chat</h2>
      </div>

      <div className="h-48 overflow-y-auto feed-scroll space-y-2 pr-1 mb-3">
        {messages.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">No messages yet.</p>
        ) : messages.map((m) => (
          <div key={m.id} className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-sm">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="font-semibold text-orange-700 text-xs">{m.userName}</span>
              {m.userRole === 'ADMIN' && (
                <span className="text-[9px] font-bold text-white bg-orange-600 px-1.5 rounded">ADMIN</span>
              )}
            </div>
            <p className="text-slate-800 break-words">{m.text}</p>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {!user ? (
        <p className="text-xs text-slate-500 text-center py-1">
          <Link to="/login" className="text-orange-600 hover:underline font-medium">Log in</Link> to chat.
        </p>
      ) : (
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => { setText(e.target.value); if (error) setError(null); }}
            maxLength={500}
            placeholder="Write a message..."
            aria-label="Chat message"
            className="flex-1 rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="px-4 py-2 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 disabled:opacity-50 transition"
          >
            Send
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-rose-600">{error}</p>}
    </section>
  );
}
