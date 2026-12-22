import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signup(name, email, password);
      navigate('/matches/demo');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-8 rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-white">Sign up</h1>
      <p className="text-sm text-slate-400 mt-1">Create a fan account to join Krikbuzz Live.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="signup-name" className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
          <input id="signup-name" type="text" required minLength={2} value={name} onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white" />
        </div>
        <div>
          <label htmlFor="signup-email" className="block text-xs font-medium text-slate-300 mb-1">Email</label>
          <input id="signup-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white" />
        </div>
        <div>
          <label htmlFor="signup-password" className="block text-xs font-medium text-slate-300 mb-1">Password</label>
          <input id="signup-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white" />
        </div>
        {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
        <button type="submit" disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-pitch-600 text-white font-semibold text-sm hover:bg-pitch-500 disabled:opacity-50 transition">
          {submitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="mt-5 text-xs text-center text-slate-400">
        Already have an account? <Link to="/login" className="text-pitch-500 hover:underline font-medium">Log in</Link>
      </p>
    </div>
  );
}
