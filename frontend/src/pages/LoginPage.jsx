import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/matches/demo';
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
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-10 rounded-3xl bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_16px_42px_-16px_rgba(23,28,25,0.2)] overflow-hidden">
      <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400" />
      <div className="p-6 sm:p-7">
        <h1 className="font-display text-2xl font-bold text-[#171c19]">Log in</h1>
        <p className="text-xs text-slate-500 mt-1">Sign in to predict overs, chat, and ask Krik Bot.</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl bg-[#f7f4eb] border border-[#e0d7c0] px-3.5 py-2.5 text-sm text-[#171c19] focus:bg-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl bg-[#f7f4eb] border border-[#e0d7c0] px-3.5 py-2.5 text-sm text-[#171c19] focus:bg-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold text-sm shadow-sm disabled:opacity-50 transition"
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <p className="mt-5 text-xs text-center text-slate-500">
          No account? <Link to="/signup" className="text-amber-700 hover:underline font-semibold">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
