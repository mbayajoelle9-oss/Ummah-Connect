'use client';

/** Histogramme SVG (sans dépendance). */
export function BarChart({ data, label }: { data: { label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 320, h = 140, bw = w / data.length;
  return (
    <svg viewBox={`0 0 ${w} ${h + 24}`} role="img" aria-label={label} className="w-full">
      {data.map((d, i) => {
        const bh = (d.value / max) * h;
        return (
          <g key={d.label}>
            <rect x={i * bw + 10} y={h - bh} width={bw - 20} height={Math.max(bh, 2)} rx={6} className="fill-brand dark:fill-gold" opacity={d.value ? 1 : 0.25} />
            {d.value > 0 && <text x={i * bw + bw / 2} y={h - bh - 6} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300" fontSize="11" fontWeight="600">{d.value}</text>}
            <text x={i * bw + bw / 2} y={h + 16} textAnchor="middle" className="fill-slate-400" fontSize="10">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Jauge circulaire (taux). value entre 0 et 1, ou null. */
export function Ring({ value, label }: { value: number | null; label: string }) {
  const r = 52, c = 2 * Math.PI * r, v = value ?? 0;
  return (
    <svg viewBox="0 0 140 140" role="img" aria-label={`${label} : ${value == null ? 'aucune donnée' : Math.round(v * 100) + ' %'}`} className="w-36 h-36 mx-auto">
      <circle cx="70" cy="70" r={r} fill="none" strokeWidth="14" className="stroke-slate-100 dark:stroke-slate-800" />
      <circle cx="70" cy="70" r={r} fill="none" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} transform="rotate(-90 70 70)" className="stroke-brand dark:stroke-gold" />
      <text x="70" y="76" textAnchor="middle" fontSize="24" fontWeight="700" className="fill-slate-800 dark:fill-slate-100">{value == null ? '—' : `${Math.round(v * 100)}%`}</text>
    </svg>
  );
}

/** Barre empilée horizontale avec légende. */
export function StackedBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  if (!total) return <p className="text-sm text-slate-500">Aucune donnée.</p>;
  return (
    <div>
      <div className="flex h-3 rounded-full overflow-hidden" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(', ')}>
        {parts.filter((p) => p.value).map((p) => <div key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {parts.map((p) => <li key={p.label} className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />{p.label} <b className="ml-auto">{p.value}</b></li>)}
      </ul>
    </div>
  );
}
