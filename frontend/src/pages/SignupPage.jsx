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
    <div className="max-w-sm mx-auto mt-10 rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
      <h1 className="font-display text-xl font-bold text-slate-900">Sign up</h1>
      <p className="text-xs text-slate-500 mt-1">Create a fan account on Krikbuzz.</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label htmlFor="signup-name" className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
          <input id="signup-name" type="text" required minLength={2} value={name} onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900" />
        </div>
        <div>
          <label htmlFor="signup-email" className="block text-xs font-medium text-slate-700 mb-1">Email</label>
          <input id="signup-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900" />
        </div>
        <div>
          <label htmlFor="signup-password" className="block text-xs font-medium text-slate-700 mb-1">Password</label>
          <input id="signup-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-sm text-slate-900" />
        </div>
        {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
        <button type="submit" disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-orange-600 text-white font-semibold text-sm hover:bg-orange-700 disabled:opacity-50 transition">
          {submitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="mt-4 text-xs text-center text-slate-500">
        Already have an account? <Link to="/login" className="text-orange-600 hover:underline font-medium">Log in</Link>
      </p>
    </div>
  );
}
