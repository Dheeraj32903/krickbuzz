import { useEffect, useRef, useState } from 'react';

const TABS = [
  {
    id: 'live',
    label: 'Live',
    icon: (active) =>
      active ? (
        <svg className="w-[21px] h-[21px] text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
          <path d="M8.5 15.5a5 5 0 010-7" />
          <path d="M15.5 8.5a5 5 0 010 7" />
          <path d="M5.6 18.4a9 9 0 010-12.8" />
          <path d="M18.4 5.6a9 9 0 010 12.8" />
        </svg>
      ) : (
        <svg className="w-[21px] h-[21px] text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
          <path d="M8.5 15.5a5 5 0 010-7" />
          <path d="M15.5 8.5a5 5 0 010 7" />
          <path d="M5.6 18.4a9 9 0 010-12.8" />
          <path d="M18.4 5.6a9 9 0 010 12.8" />
        </svg>
      ),
  },
  {
    id: 'scorecard',
    label: 'Scorecard',
    icon: (active) =>
      active ? (
        <svg className="w-[21px] h-[21px] text-amber-600" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M4.5 6.75A.75.75 0 015.25 6h13.5a.75.75 0 010 1.5H5.25a.75.75 0 01-.75-.75zm0 5.25a.75.75 0 01.75-.75h13.5a.75.75 0 010 1.5H5.25a.75.75 0 01-.75-.75zm0 5.25a.75.75 0 01.75-.75h8.25a.75.75 0 010 1.5H5.25a.75.75 0 01-.75-.75z" clipRule="evenodd" />
        </svg>
      ) : (
        <svg className="w-[21px] h-[21px] text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6.5h16M4 12h16M4 17.5h10" />
        </svg>
      ),
  },
  {
    id: 'predict',
    label: 'Predict',
    icon: (active) =>
      active ? (
        <svg className="w-[21px] h-[21px] text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      ) : (
        <svg className="w-[21px] h-[21px] text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      ),
  },
  {
    id: 'chat',
    label: 'Chat',
    icon: (active) =>
      active ? (
        <svg className="w-[21px] h-[21px] text-amber-600" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 01-.814 1.686.75.75 0 00.44 1.223z" clipRule="evenodd" />
        </svg>
      ) : (
        <svg className="w-[21px] h-[21px] text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 11.75c0 4.28-4.03 7.75-9 7.75a9.9 9.9 0 01-4.12-.88L3.5 19.75l1.2-3.4C3.94 15.02 3 13.45 3 11.75 3 7.47 7.03 4 12 4s9 3.47 9 7.75z" />
        </svg>
      ),
  },
];

const NAV_HEIGHT = 68;
const INNER_PAD_X = 12;

export default function FloatingNavBar({ activeTab, onChange, chatCount = 0 }) {
  const navRef = useRef(null);
  const [navWidth, setNavWidth] = useState(380);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return undefined;

    const update = () => {
      const next = el.getBoundingClientRect().width;
      if (next > 0) setNavWidth(next);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const activeIndex = Math.max(0, TABS.findIndex((t) => t.id === activeTab));
  const innerWidth = Math.max(0, navWidth - INNER_PAD_X * 2);
  const slotWidth = innerWidth / TABS.length;
  const activeCenterX = INNER_PAD_X + slotWidth * activeIndex + slotWidth / 2;

  const baseY = NAV_HEIGHT - 9;
  const topY = 6;
  const waveCenter = navWidth;
  const archHalf = Math.max(38, Math.min(48, slotWidth * 0.5));
  const shoulder = archHalf * 1.58;
  const ctrlBottom = archHalf * 0.88;
  const ctrlTop = archHalf * 1.04;

  const wavePath = [
    `M 0 ${baseY}`,
    `L ${waveCenter - shoulder} ${baseY}`,
    `C ${waveCenter - ctrlBottom} ${baseY}, ${waveCenter - ctrlTop} ${topY}, ${waveCenter} ${topY}`,
    `C ${waveCenter + ctrlTop} ${topY}, ${waveCenter + ctrlBottom} ${baseY}, ${waveCenter + shoulder} ${baseY}`,
    `L ${navWidth * 2} ${baseY}`,
  ].join(' ');

  const fillPath = `${wavePath} L ${navWidth * 2} ${NAV_HEIGHT} L 0 ${NAV_HEIGHT} Z`;
  const translateX = activeCenterX - navWidth;

  return (
    <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
      <nav
        ref={navRef}
        aria-label="Match centre navigation"
        style={{ height: `${NAV_HEIGHT}px` }}
        className="relative pointer-events-auto w-full max-w-[390px] rounded-full bg-[#fdfbf6]/95 backdrop-blur-md border border-[#e5dec9] shadow-[0_12px_32px_rgba(30,24,10,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] overflow-hidden"
      >
        <svg
          width={navWidth * 2}
          height={NAV_HEIGHT}
          viewBox={`0 0 ${navWidth * 2} ${NAV_HEIGHT}`}
          aria-hidden="true"
          className="absolute top-0 left-0 pointer-events-none"
          style={{
            transform: `translate3d(${translateX}px, 0, 0)`,
            transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
        >
          <defs>
            <linearGradient id="kb-wave-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d97706" stopOpacity="0.11" />
              <stop offset="100%" stopColor="#d97706" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={fillPath} fill="url(#kb-wave-fill)" />
          <path
            d={wavePath}
            fill="none"
            stroke="#d97706"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div
          className="relative z-10 grid grid-cols-4 h-full"
          style={{ paddingLeft: `${INNER_PAD_X}px`, paddingRight: `${INNER_PAD_X}px` }}
        >
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChange(tab.id)}
                aria-current={active ? 'page' : undefined}
                className="relative flex flex-col items-center justify-center pt-1 pb-2 gap-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 rounded-full transition-transform active:scale-95"
              >
                <span className="relative flex items-center justify-center transition-transform duration-200">
                  {tab.icon(active)}
                  {tab.id === 'chat' && chatCount > 0 && !active && (
                    <span className="absolute -top-0.5 -right-1 h-[7px] w-[7px] rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </span>
                <span
                  className={`h-[4px] w-[4px] rounded-full transition-all duration-200 ${
                    active ? 'bg-amber-500 scale-100 opacity-100' : 'bg-transparent scale-0 opacity-0'
                  }`}
                />
                <span
                  className={`text-[10.5px] leading-none tracking-tight transition-colors duration-200 ${
                    active ? 'text-slate-900 font-semibold' : 'text-slate-500 font-medium'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
