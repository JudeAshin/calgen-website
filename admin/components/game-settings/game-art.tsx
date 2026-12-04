/**
 * Illustrated banners for the game cards (drawn in SVG, so they stay sharp and need no image files).
 * Swap for the app's real game artwork any time by returning an <img> here instead.
 */

function Carrom() {
  const coins = [
    [200, 70, '#fde68a'], [186, 62, '#1f2937'], [214, 62, '#1f2937'], [186, 78, '#fde68a'], [214, 78, '#fde68a'],
    [200, 56, '#fde68a'], [200, 84, '#1f2937'], [172, 70, '#1f2937'], [228, 70, '#fde68a'],
  ] as const;
  return (
    <svg viewBox="-80 0 560 140" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="cw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b45309" /><stop offset="1" stopColor="#7c2d12" /></linearGradient>
        <linearGradient id="cb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde7c0" /><stop offset="1" stopColor="#f2c98a" /></linearGradient>
      </defs>
      <rect x="-80" width="560" height="140" fill="url(#cw)" />
      {[...Array(9)].map((_, i) => <path key={i} d={`M0 ${10 + i * 16} Q200 ${2 + i * 16} 400 ${14 + i * 16}`} stroke="#000" strokeOpacity="0.08" fill="none" />)}
      <g transform="rotate(-8 200 70)">
        <rect x="128" y="-2" width="144" height="144" rx="10" fill="#5b2a0c" />
        <rect x="138" y="8" width="124" height="124" rx="4" fill="url(#cb)" />
        {[[146, 16], [254, 16], [146, 124], [254, 124]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill="#111827" />)}
        <circle cx="200" cy="70" r="26" fill="none" stroke="#b45309" strokeWidth="1.5" />
        <circle cx="200" cy="70" r="31" fill="none" stroke="#b45309" strokeWidth="0.8" />
        <rect x="160" y="112" width="80" height="6" rx="3" fill="none" stroke="#b45309" strokeWidth="1.2" />
        {coins.map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="6.5" fill={c} stroke="#00000030" />)}
        <circle cx="200" cy="70" r="6.5" fill="#dc2626" stroke="#7f1d1d" />
        <circle cx="200" cy="115" r="8.5" fill="#f8fafc" stroke="#94a3b8" />
      </g>
      <circle cx="70" cy="40" r="9" fill="#1f2937" /><circle cx="95" cy="100" r="9" fill="#fde68a" /><circle cx="330" cy="38" r="9" fill="#fde68a" />
      <circle cx="315" cy="104" r="9" fill="#dc2626" />
    </svg>
  );
}

function Ludo() {
  const q = [
    { x: 0, y: 0, c: '#ef4444' }, { x: 1, y: 0, c: '#22c55e' }, { x: 0, y: 1, c: '#3b82f6' }, { x: 1, y: 1, c: '#eab308' },
  ];
  return (
    <svg viewBox="-80 0 560 140" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <defs><linearGradient id="lb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1e40af" /><stop offset="1" stopColor="#312e81" /></linearGradient></defs>
      <rect x="-80" width="560" height="140" fill="url(#lb)" />
      {[...Array(12)].map((_, i) => <circle key={i} cx={(i * 47) % 400} cy={(i * 29) % 140} r="2" fill="#fff" fillOpacity="0.25" />)}
      <g transform="rotate(6 200 70)">
        <rect x="132" y="2" width="136" height="136" rx="10" fill="#f8fafc" />
        {q.map(({ x, y, c }) => (
          <g key={c}>
            <rect x={138 + x * 76} y={8 + y * 76} width="48" height="48" rx="6" fill={c} />
            <rect x={146 + x * 76} y={16 + y * 76} width="32" height="32" rx="5" fill="#fff" />
            {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <circle key={`${a}${b}`} cx={154 + x * 76 + a * 16} cy={24 + y * 76 + b * 16} r="5" fill={c} />)}
          </g>
        ))}
        <polygon points="186,56 214,56 200,70" fill="#22c55e" /><polygon points="214,56 214,84 200,70" fill="#eab308" />
        <polygon points="214,84 186,84 200,70" fill="#3b82f6" /><polygon points="186,84 186,56 200,70" fill="#ef4444" />
      </g>
      <g transform="rotate(-14 315 92)">
        <rect x="292" y="70" width="44" height="44" rx="9" fill="#fff" stroke="#cbd5e1" />
        {[[304, 82], [324, 82], [314, 92], [304, 102], [324, 102]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill="#1e293b" />)}
      </g>
      <g><path d="M70 98 a12 12 0 1 1 0.1 0 z" fill="#ef4444" /><rect x="62" y="96" width="16" height="12" rx="3" fill="#ef4444" /></g>
      <g><circle cx="96" cy="44" r="11" fill="#22c55e" /><rect x="88" y="52" width="16" height="11" rx="3" fill="#22c55e" /></g>
    </svg>
  );
}

function TruthOrDare() {
  return (
    <svg viewBox="-80 0 560 140" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <defs><linearGradient id="td" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7c3aed" /><stop offset="1" stopColor="#db2777" /></linearGradient></defs>
      <rect x="-80" width="560" height="140" fill="url(#td)" />
      {[...Array(14)].map((_, i) => <text key={i} x={(i * 61) % 400} y={18 + ((i * 37) % 120)} fontSize={10 + (i % 3) * 5} fill="#fff" fillOpacity="0.14" fontFamily="Arial" fontWeight="bold">?</text>)}
      <g transform="rotate(-10 160 72)">
        <rect x="112" y="16" width="96" height="112" rx="12" fill="#fff" />
        <text x="160" y="64" textAnchor="middle" fontSize="34" fontWeight="900" fill="#7c3aed" fontFamily="Arial">?</text>
        <text x="160" y="100" textAnchor="middle" fontSize="17" fontWeight="800" fill="#4c1d95" fontFamily="Arial" letterSpacing="2">TRUTH</text>
      </g>
      <g transform="rotate(9 246 72)">
        <rect x="198" y="16" width="96" height="112" rx="12" fill="#111827" />
        <path d="M246 38 c10 12 14 20 6 32 c-2 -6 -6 -8 -8 -8 c2 8 -2 14 -8 16 c-8 -10 -4 -22 10 -40 z" fill="#f472b6" />
        <text x="246" y="100" textAnchor="middle" fontSize="17" fontWeight="800" fill="#f9a8d4" fontFamily="Arial" letterSpacing="2">DARE</text>
      </g>
    </svg>
  );
}

function Fallback() {
  return (
    <svg viewBox="-80 0 560 140" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <defs><linearGradient id="fb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0f8a5f" /><stop offset="1" stopColor="#115e59" /></linearGradient></defs>
      <rect x="-80" width="560" height="140" fill="url(#fb)" />
    </svg>
  );
}

export function GameArt({ type }: { type: string }) {
  if (type === 'carrom') return <Carrom />;
  if (type === 'ludo') return <Ludo />;
  if (type === 'truth_or_dare') return <TruthOrDare />;
  return <Fallback />;
}

export const GAME_TAGLINE: Record<string, string> = {
  carrom: 'Flick, pocket, win. A quick board game.',
  ludo: 'Race all four tokens home first.',
  truth_or_dare: 'Answer honestly or take the dare.',
};
