import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-pitch-600 text-white text-sm shadow">
            KB
          </span>
          <span>
            Krikbuzz <span className="text-pitch-500">Live</span>
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Primary navigation">
          <Link to="/matches/demo" className="text-sm text-slate-300 hover:text-white px-2 py-1 rounded">
            Live Match
          </Link>
          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs text-slate-300 bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-full">
                {user.name}
                {isAdmin && <span className="ml-1.5 text-amber-400 font-semibold">ADMIN</span>}
              </span>
              <button
                type="button"
                onClick={() => { logout(); navigate('/'); }}
                className="text-xs sm:text-sm px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="text-sm px-3 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition">
                Log in
              </Link>
              <Link to="/signup" className="text-sm px-3 py-1.5 rounded-lg bg-pitch-600 text-white hover:bg-pitch-500 font-medium transition">
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
