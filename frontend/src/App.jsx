import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import MatchCentrePage from './pages/MatchCentrePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';

export default function App() {
  return (
    <div className="relative min-h-screen text-slate-900 flex flex-col isolate">
      {/* Global subtle cricket stadium background shared across ALL pages */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat scale-[1.02]"
        style={{ backgroundImage: "url('/stadium-bg.jpg')" }}
      />
      {/* Warm translucent ivory veil so cards stay crisp and legible everywhere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#f6f2e8]/45 via-[#f4efe3]/55 to-[#eee8da]/68 backdrop-blur-[1px]"
      />

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 pb-28 lg:pb-10">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/matches/:id" element={<MatchCentrePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
