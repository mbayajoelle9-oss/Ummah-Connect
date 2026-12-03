'use client';
import { FormEvent, useMemo, useState } from 'react';
import { post, useList } from '@/lib/client';
import { Avatar, Badge, Button, Card, EmptyState, ErrorNote, Field, Modal, PageHeader, Skeleton, inputCls, useDebounced, useToast } from '@/lib/ui';
import { Icon } from '@/lib/icons';

const CATS: Record<string, string> = { PRAYER: 'Prière', JUMUAH: "Jumu'ah", RAMADAN: 'Ramadan', EID: 'Aïd', CONFERENCE: 'Conférence', TEACHING: 'Enseignement', YOUTH: 'Jeunesse', GATHERING: 'Rencontre', CHARITY: 'Caritatif' };

function DateBlock({ d }: { d: string }) {
  const dt = new Date(d);
  return (
    <div className="w-14 shrink-0 rounded-xl bg-brand-tint dark:bg-slate-800 text-center py-2">
      <div className="text-xs uppercase text-brand dark:text-gold font-medium">{dt.toLocaleDateString('fr-FR', { month: 'short' })}</div>
      <div className="text-xl font-semibold leading-none mt-0.5">{dt.getDate()}</div>
    </div>
  );
}

export default function Events() {
  const toast = useToast();
  const { data, error, loading, reload } = useList<any>('events');
  const members = useList<any>('members');
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manage, setManage] = useState<any>(null);
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 150).toLowerCase();
  const now = Date.now();
  const upcoming = data.filter((e) => +new Date(e.startsAt) >= now);
  const past = data.filter((e) => +new Date(e.startsAt) < now).reverse();
  const shown = useMemo(() => members.data.filter((m) => `${m.firstName} ${m.lastName}`.toLowerCase().includes(dq)), [members.data, dq]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true);
    try {
      await post('events', {
        category: f.get('category'), title: f.get('title'), startsAt: new Date(String(f.get('startsAt'))).toISOString(),
        ...(f.get('location') && { location: f.get('location') }), ...(f.get('responsible') && { responsible: f.get('responsible') }),
        ...(f.get('description') && { description: f.get('description') }), ...(f.get('capacity') && { capacity: Number(f.get('capacity')) }), registrationOpen: f.get('reg') === 'on',
      });
      toast('Activité créée.'); setCreate(false); reload();
    } catch (err: any) { toast(err.message, 'err'); }
    setBusy(false);
  }
  async function act(kind: 'register' | 'attendance', memberId: string) {
    try {
      await post(`events/${manage._id}/${kind}`, kind === 'attendance' ? { memberId, method: 'MANUAL_WITH_CONSENT' } : { memberId });
      toast(kind === 'attendance' ? 'Présence enregistrée.' : 'Inscription enregistrée.'); reload();
    } catch (e: any) { toast(e.message.includes('FULL') || e.message.includes('fermées') ? 'Activité complète ou inscriptions fermées.' : e.message, 'err'); }
  }
  const Item = ({ ev }: { ev: any }) => (
    <Card className="p-4 flex gap-4 items-start">
      <DateBlock d={ev.startsAt} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><h3 className="font-medium truncate">{ev.title}</h3><Badge tone="green">{CATS[ev.category]}</Badge>{ev.registrationOpen && <Badge tone="gold">Inscriptions ouvertes</Badge>}</div>
        <p className="text-sm text-slate-500 mt-1">{new Date(ev.startsAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}{ev.location && ` · ${ev.location}`}{ev.responsible && ` · ${ev.responsible}`}</p>
        <p className="text-xs text-slate-500 mt-2">{ev.registrationsCount} inscrit(s){ev.capacity ? ` / ${ev.capacity} places` : ''} · {ev.attendanceCount} présent(s)</p>
      </div>
      <Button variant="ghost" size="sm" onClick={() => setManage(ev)}>Gérer</Button>
    </Card>
  );

  return (
    <div>
      <PageHeader title="Activités" subtitle="Prières, enseignements, rencontres et actions caritatives." action={<Button icon="plus" onClick={() => setCreate(true)}>Nouvelle activité</Button>} />
      <ErrorNote message={error} />
      {loading ? <Card><Skeleton rows={3} /></Card> : !data.length ? (
        <Card><EmptyState icon="calendar" title="Aucune activité" hint="Créez la première activité de la communauté." action={<Button icon="plus" onClick={() => setCreate(true)}>Nouvelle activité</Button>} /></Card>
      ) : (
        <div className="space-y-8">
          <section><h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 mb-3">À venir ({upcoming.length})</h2>
            <div className="grid gap-3 lg:grid-cols-2">{upcoming.map((e) => <Item key={e._id} ev={e} />)}{!upcoming.length && <p className="text-sm text-slate-500">Rien de prévu.</p>}</div></section>
          {!!past.length && <section><h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 mb-3">Passées</h2><div className="grid gap-3 lg:grid-cols-2 opacity-80">{past.slice(0, 10).map((e) => <Item key={e._id} ev={e} />)}</div></section>}
        </div>
      )}

      <Modal open={create} onClose={() => setCreate(false)} title="Nouvelle activité" wide>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Type"><select name="category" className={inputCls}>{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Titre"><input name="title" required className={inputCls} /></Field>
            <Field label="Date et heure"><input name="startsAt" type="datetime-local" required className={inputCls} /></Field>
            <Field label="Lieu"><input name="location" className={inputCls} /></Field>
            <Field label="Responsable"><input name="responsible" className={inputCls} /></Field>
            <Field label="Capacité (facultatif)"><input name="capacity" type="number" min={1} className={inputCls} /></Field>
          </div>
          <Field label="Description"><textarea name="description" rows={3} className={inputCls} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="reg" className="rounded text-brand" />Ouvrir les inscriptions</label>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setCreate(false)}>Annuler</Button><Button loading={busy}>Créer</Button></div>
        </form>
      </Modal>

      <Modal open={!!manage} onClose={() => { setManage(null); setQ(''); }} title={manage ? `${manage.title}` : ''} wide>
        <p className="text-xs bg-gold-soft dark:bg-gold/10 text-amber-900 dark:text-gold rounded-lg px-3 py-2 mb-4 flex gap-2"><Icon name="shield" className="w-4 h-4 shrink-0" />La présence est volontaire : enregistrez-la uniquement avec l'accord de la personne. Elle n'est jamais notée ni sanctionnée.</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un membre" aria-label="Rechercher un membre" className={`${inputCls} mb-3`} />
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-auto">
          {shown.map((m) => (
            <li key={m._id} className="py-2.5 flex items-center gap-3"><Avatar name={`${m.firstName} ${m.lastName}`} /><span className="flex-1 text-sm">{m.firstName} {m.lastName}</span>
              {manage?.registrationOpen && <Button size="sm" variant="secondary" onClick={() => act('register', m._id)}>Inscrire</Button>}
              <Button size="sm" variant="ghost" icon="check" onClick={() => act('attendance', m._id)}>Présent</Button></li>))}
          {!shown.length && <li className="py-6 text-center text-sm text-slate-500">Aucun membre.</li>}
        </ul>
      </Modal>
    </div>
  );
}
