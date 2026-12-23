import { useEffect, useRef, useState } from 'react';

const TABS = [
  {
    id: 'live',
    label: 'Live',
    accent: '#f97316',
    icon: (active) =>
      active ? (
        <svg className="w-[21px] h-[21px] text-orange-600" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
          <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
        </svg>
      ) : (
        <svg className="w-[21px] h-[21px] text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6a.5.5 0 00-.5-.5h-4a.5.5 0 00-.5.5v6H4a1 1 0 01-1-1v-9.5z" />
        </svg>
      ),
  },
  {
    id: 'scorecard',
    label: 'Scorecard',
    icon: (active) =>
      active ? (
        <svg className="w-[21px] h-[21px] text-orange-600" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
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
        <svg className="w-[21px] h-[21px] text-orange-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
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
        <svg className="w-[21px] h-[21px] text-orange-600" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 01-.814 1.686.75.75 0 00.44 1.223z" clipRule="evenodd" />
        </svg>
      ) : (
        <svg className="w-[21px] h-[21px] text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 11.75c0 4.28-4.03 7.75-9 7.75a9.9 9.9 0 01-4.12-.88L3.5 19.75l1.2-3.4C3.94 15.02 3 13.45 3 11.75 3 7.47 7.03 4 12 4s9 3.47 9 7.75z" />
        </svg>
      ),
  },
  {
    id: 'ask',
    label: 'Ask AI',
    icon: (active) => (
      <img
        src="/krik-bot.png"
        alt=""
        className={`w-[24px] h-[24px] object-contain transition-all duration-200 ${
          active ? 'opacity-100 scale-110' : 'opacity-70 grayscale-[35%]'
        }`}
      />
    ),
  },
];

const NAV_HEIGHT = 70;
const INNER_PAD_X = 10;

export default function FloatingNavBar({ activeTab, onChange, chatCount = 0 }) {
  const navRef = useRef(null);
  const [navWidth, setNavWidth] = useState(400);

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
  const archHalf = Math.max(38, Math.min(46, slotWidth * 0.54));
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
        className="relative pointer-events-auto w-full max-w-[430px] rounded-full bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_12px_32px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] overflow-hidden"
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
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.11" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={fillPath} fill="url(#kb-wave-fill)" />
          <path
            d={wavePath}
            fill="none"
            stroke="#f97316"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div
          className="relative z-10 grid grid-cols-5 h-full"
          style={{ paddingLeft: `${INNER_PAD_X}px`, paddingRight: `${INNER_PAD_X}px` }}
        >
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            const dotColor = 'bg-orange-500';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChange(tab.id)}
                aria-current={active ? 'page' : undefined}
                className="relative flex flex-col items-center justify-center pt-1 pb-2 gap-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/70 rounded-full transition-transform active:scale-95"
              >
                <span className="relative flex items-center justify-center transition-transform duration-200">
                  {tab.icon(active)}
                  {tab.id === 'chat' && chatCount > 0 && !active && (
                    <span className="absolute -top-0.5 -right-1 h-[7px] w-[7px] rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </span>
                <span
                  className={`h-[4px] w-[4px] rounded-full transition-all duration-200 ${
                    active ? `${dotColor} scale-100 opacity-100` : 'bg-transparent scale-0 opacity-0'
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
