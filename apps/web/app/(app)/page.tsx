'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { Card, ErrorNote, PageHeader } from '@/lib/ui';
import { Icon, IconName } from '@/lib/icons';
import { BarChart, Ring, StackedBar } from '@/lib/charts';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const STATUS: [string, string, string][] = [['SUBMITTED', 'Soumises', '#94A3B8'], ['RECEIVED', 'Reçues', '#38BDF8'], ['EVALUATED', 'Évaluées', '#C9A227'], ['VALIDATED', 'Validées', '#0B6B52'], ['ASSIGNED', 'Attribuées', '#064E3B'], ['FOLLOWED', 'Suivies', '#6366F1'], ['CLOSED', 'Clôturées', '#475569']];

function Stat({ icon, label, value, loading }: { icon: IconName; label: string; value: any; loading: boolean }) {
  return (
    <Card className="p-5 flex items-center gap-4">
      <span className="w-11 h-11 rounded-xl bg-brand-tint text-brand dark:bg-slate-800 dark:text-gold flex items-center justify-center"><Icon name={icon} /></span>
      <div><div className="text-sm text-slate-500 dark:text-slate-400">{label}</div>
        {loading ? <div className="h-7 w-14 mt-1 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" /> : <div className="text-2xl font-semibold">{value ?? '—'}</div>}</div>
    </Card>
  );
}

export default function Dashboard() {
  const [s, setS] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [err, setErr] = useState('');
  useEffect(() => { api('dashboard/summary').then(setS).catch((e) => setErr(e.message)); api('dashboard/trends').then(setTrends).catch(() => {}); }, []);
  const loading = !s && !err;
  const label = (m: string) => MONTHS[Number(m.slice(5)) - 1];
  return (
    <div>
      <PageHeader title="Vue d'ensemble" subtitle="Indicateurs agrégés : aucune donnée nominative n'apparaît sur cette page." />
      <ErrorNote message={err} />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat icon="users" label="Membres inscrits" value={s?.members} loading={loading} />
        <Stat icon="plus" label="Nouveaux (30 jours)" value={s?.newMembers30d} loading={loading} />
        <Stat icon="calendar" label="Activités" value={s?.events} loading={loading} />
        <Stat icon="pin" label="Mosquées" value={s?.mosques} loading={loading} />
        <Stat icon="lifebuoy" label="Demandes sociales" value={s?.socialRequests} loading={loading} />
        <Stat icon="check" label="Dossiers clôturés" value={s?.socialClosed} loading={loading} />
        <Stat icon="send" label="SMS envoyés" value={s?.messagesSent} loading={loading} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <Card className="p-5"><h2 className="font-medium mb-3">Nouveaux membres par mois</h2><BarChart label="Nouveaux membres par mois" data={trends.map((t) => ({ label: label(t.month), value: t.members }))} /></Card>
        <Card className="p-5"><h2 className="font-medium mb-3">Activités par mois</h2><BarChart label="Activités par mois" data={trends.map((t) => ({ label: label(t.month), value: t.events }))} /></Card>
        <Card className="p-5"><h2 className="font-medium mb-3">Taux de livraison des SMS</h2><Ring value={s?.deliveryRate ?? null} label="Taux de livraison des SMS" /></Card>
      </div>
      <Card className="p-5 mt-4"><h2 className="font-medium mb-3">Avancement des demandes sociales</h2>
        <StackedBar parts={STATUS.map(([k, l, c]) => ({ label: l, color: c, value: s?.socialByStatus?.[k] || 0 }))} /></Card>
    </div>
  );
}
