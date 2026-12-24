import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || '';

  return (
    <header className="sticky top-0 z-30 border-b border-[#e5dcc5] bg-[#f8f4ea]/90 backdrop-blur-md shadow-[0_2px_14px_rgba(120,90,30,0.06)]">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-end gap-3">
        {/* Centered Stylish Cricket Ball + Seam Brand Mark */}
        <Link
          to="/"
          className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2.5 whitespace-nowrap"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-sm shrink-0">
            <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M7.2 5.4c3.6 3.8 3.6 9.4 0 13.2" strokeLinecap="round" strokeDasharray="2 2.2" />
              <path d="M16.8 5.4c-3.6 3.8-3.6 9.4 0 13.2" strokeLinecap="round" strokeDasharray="2 2.2" />
            </svg>
          </span>
          <div className="leading-none">
            <span className="font-display font-extrabold text-[17px] tracking-tight text-slate-900 block">
              Krikbuzz
            </span>
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-amber-700 block mt-0.5">
              Live Match Centre
            </span>
          </div>
        </Link>

        {/* Right Side: Minimal Profile Icon (ONLY when logged in) */}
        <div className="flex items-center gap-3">
          {user && (
            /* Minimal Profile Icon -> ONLY Name + Logout */
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Profile menu"
                aria-expanded={menuOpen}
                className="h-9 w-9 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white font-display text-sm font-bold flex items-center justify-center shadow-sm hover:opacity-95 active:scale-95 transition"
              >
                {initial}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-44 rounded-2xl bg-[#fdfbf6] border border-[#e5dec9] shadow-[0_12px_30px_rgba(30,24,10,0.14)] overflow-hidden py-1.5 z-50"
                >
                  <div className="px-4 py-2 border-b border-[#ece5d3]">
                    <p className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                      {user.name}
                      {isAdmin && (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500 text-white">
                          ADMIN
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      navigate('/');
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
