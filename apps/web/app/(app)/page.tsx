'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

export default function Dashboard() {
  const [s, setS] = useState<any>(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('dashboard/summary').then(setS).catch((e) => setErr(e.message)); }, []);
  const cards: [string, any][] = [
    ['Membres inscrits', s?.members], ['Nouveaux (30 j)', s?.newMembers30d], ['Mosquées', s?.mosques], ['Activités', s?.events],
    ['Demandes sociales', s?.socialRequests], ['Dossiers clôturés', s?.socialClosed], ['SMS envoyés', s?.messagesSent],
    ['Taux de livraison', s?.deliveryRate == null ? (s ? 'n/a' : undefined) : `${Math.round(s.deliveryRate * 100)} %`],
  ];
  return (
    <div>
      <h2 className="text-2xl font-semibold text-emerald mb-4">Tableau de bord</h2>
      {err && <p className="text-red-700 mb-3">{err}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map(([l, v]) => (
          <div key={l} className="rounded-xl bg-white border-t-4 border-gold p-5 shadow-sm">
            <div className="text-sm text-slate-500">{l}</div><div className="text-3xl font-bold text-emerald">{v ?? '—'}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
