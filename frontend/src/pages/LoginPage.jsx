import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/matches/demo');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-10 rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
      <h1 className="font-display text-xl font-bold text-slate-900">Log in</h1>
      <p className="text-xs text-slate-500 mt-1">Sign in to predict overs, chat, and ask match stats.</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1">Email</label>
          <input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900" />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 mb-1">Password</label>
          <input id="login-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900" />
        </div>
        {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
        <button type="submit" disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-orange-600 text-white font-semibold text-sm hover:bg-orange-700 disabled:opacity-50 transition">
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-4 text-xs text-center text-slate-500">
        No account? <Link to="/signup" className="text-orange-600 hover:underline font-medium">Sign up</Link>
      </p>
    </div>
  );
}
