const COUNTRY_CODES = {
  india: 'in',
  ind: 'in',
  australia: 'au',
  aus: 'au',
  england: 'gb-eng',
  eng: 'gb-eng',
  pakistan: 'pk',
  pak: 'pk',
  'south africa': 'za',
  sa: 'za',
  'new zealand': 'nz',
  nz: 'nz',
  'sri lanka': 'lk',
  sl: 'lk',
  bangladesh: 'bd',
  ban: 'bd',
  afghanistan: 'af',
  afg: 'af',
  ireland: 'ie',
  ire: 'ie',
};

export function getCountryCode(teamName) {
  if (!teamName) return null;
  return COUNTRY_CODES[teamName.trim().toLowerCase()] || null;
}

export default function TeamFlag({ team, size = 'md' }) {
  const code = getCountryCode(team);
  const dims =
    size === 'sm'
      ? 'w-5 h-3.5'
      : size === 'lg'
      ? 'w-11 h-7'
      : 'w-8 h-5';

  if (code) {
    return (
      <img
        src={`https://flagcdn.com/w80/${code}.png`}
        alt={`${team} flag`}
        loading="lazy"
        className={`${dims} object-cover rounded-[3px] border border-white/15 shrink-0`}
      />
    );
  }

  // Fallback monogram for non-country / franchise teams
  return (
    <span
      aria-label={`${team} badge`}
      className={`${dims} inline-flex items-center justify-center rounded-[3px] bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200 uppercase shrink-0`}
    >
      {(team || 'TM').slice(0, 3)}
    </span>
  );
}
