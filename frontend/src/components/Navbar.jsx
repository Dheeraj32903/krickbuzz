import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-orange-600 text-white font-display font-extrabold text-xs tracking-tight">
            KB
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-slate-900">
            Krikbuzz
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Primary navigation">
          <Link
            to="/"
            className="hidden sm:inline-block text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 transition"
          >
            Matches
          </Link>
          <Link
            to="/matches/demo"
            className="hidden sm:inline-block text-xs font-semibold text-orange-600 hover:text-orange-700 px-2.5 py-1.5 transition"
          >
            Live Score
          </Link>
          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md">
                {user.name}
                {isAdmin && <span className="ml-1.5 text-orange-600 font-semibold">ADMIN</span>}
              </span>
              <button
                type="button"
                onClick={() => { logout(); navigate('/'); }}
                className="text-xs font-medium px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="text-xs font-medium px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 transition"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="text-xs px-3.5 py-1.5 rounded-md bg-orange-600 text-white font-semibold hover:bg-orange-700 transition"
              >
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
