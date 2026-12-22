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
    <div className="max-w-md mx-auto mt-8 rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-white">Log in</h1>
      <p className="text-sm text-slate-400 mt-1">Sign in to predict overs, chat with fans, and ask the match AI.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1">Email</label>
          <input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white" />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-xs font-medium text-slate-300 mb-1">Password</label>
          <input id="login-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white" />
        </div>
        {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
        <button type="submit" disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-pitch-600 text-white font-semibold text-sm hover:bg-pitch-500 disabled:opacity-50 transition">
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-5 text-xs text-center text-slate-400">
        New here? <Link to="/signup" className="text-pitch-500 hover:underline font-medium">Create an account</Link>
      </p>
    </div>
  );
}
