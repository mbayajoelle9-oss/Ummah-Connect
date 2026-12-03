'use client';
import { FormEvent, useState } from 'react';
import { patch, post, useList } from '@/lib/client';
import { Avatar, Badge, Button, Card, EmptyState, ErrorNote, Field, Modal, PageHeader, Skeleton, inputCls, useToast } from '@/lib/ui';
import { Icon } from '@/lib/icons';

const CATS: Record<string, string> = { FOOD: 'Alimentaire', MEDICAL: 'Médicale', SCHOOL: 'Scolaire', FINANCIAL: 'Financière', ORPHAN: 'Orphelins', WIDOW: 'Veuves', FAMILY: 'Accompagnement familial', PROFESSIONAL: 'Professionnelle', EMERGENCY: 'Urgence' };
const STATUS: Record<string, string> = { SUBMITTED: 'Soumise', RECEIVED: 'Reçue', EVALUATED: 'Évaluée', VALIDATED: 'Validée', ASSIGNED: 'Attribuée', FOLLOWED: 'Suivie', CLOSED: 'Clôturée', REFERRED: 'Orientée', REJECTED: 'Refusée' };
const STEPS = ['SUBMITTED', 'RECEIVED', 'EVALUATED', 'VALIDATED', 'ASSIGNED', 'FOLLOWED', 'CLOSED'];
const NEXT: Record<string, string[]> = { SUBMITTED: ['RECEIVED'], RECEIVED: ['EVALUATED'], EVALUATED: ['VALIDATED', 'REFERRED', 'REJECTED'], VALIDATED: ['ASSIGNED'], ASSIGNED: ['FOLLOWED', 'CLOSED'], FOLLOWED: ['CLOSED'], REFERRED: ['CLOSED'], REJECTED: ['CLOSED'], CLOSED: [] };
const KINDS: Record<string, string> = { VISIT: 'Visite', DISTRIBUTION: 'Distribution', CALL: 'Appel', REFERRAL: 'Orientation', OTHER: 'Autre' };
const tone = (s: string) => (s === 'CLOSED' ? 'slate' : s === 'REJECTED' ? 'red' : s === 'SUBMITTED' ? 'gold' : 'green') as any;

function Stepper({ status }: { status: string }) {
  const idx = STEPS.indexOf(status);
  const off = idx === -1; // REFERRED / REJECTED : hors parcours
  return (
    <ol className="flex items-center gap-1" aria-label={`Étape : ${STATUS[status]}`}>
      {STEPS.map((s, i) => <li key={s} title={STATUS[s]} className={`h-1.5 flex-1 rounded-full ${!off && i <= idx ? 'bg-brand dark:bg-gold' : 'bg-slate-200 dark:bg-slate-700'}`} />)}
    </ol>
  );
}

export default function Social() {
  const toast = useToast();
  const [filter, setFilter] = useState('');
  const { data, error, loading, reload } = useList<any>(`social${filter ? `?status=${filter}` : ''}`);
  const members = useList<any>('members');
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const current = data.find((r) => r._id === openId);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true);
    try { await post('social', { memberId: f.get('memberId'), category: f.get('category'), details: f.get('details') || undefined }); toast('Demande enregistrée.'); setCreate(false); reload(); }
    catch (err: any) { toast(err.message, 'err'); }
    setBusy(false);
  }
  async function move(id: string, status: string) { try { await patch(`social/${id}/status`, { status }); toast(`Statut : ${STATUS[status]}.`); reload(); } catch (e: any) { toast(e.message, 'err'); } }
  async function note(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    try { await post(`social/${openId}/interventions`, { note: f.get('note'), kind: f.get('kind') }); form.reset(); toast('Intervention ajoutée.'); reload(); } catch (err: any) { toast(err.message, 'err'); }
  }

  return (
    <div>
      <PageHeader title="Assistance sociale" subtitle="Demandes confidentielles, séparées de la fréquentation. Chaque consultation est journalisée." action={<Button icon="plus" onClick={() => setCreate(true)}>Nouvelle demande</Button>} />
      <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Filtrer par statut">
        {[['', 'Toutes'], ...Object.entries(STATUS)].map(([k, v]) => (
          <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k}
            className={`rounded-full px-3 py-1.5 text-sm border transition ${filter === k ? 'bg-brand text-white border-brand' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>{v}</button>))}
      </div>
      <ErrorNote message={error} />
      {loading ? <Card><Skeleton rows={3} /></Card> : !data.length ? <Card><EmptyState icon="lifebuoy" title="Aucune demande" hint={filter ? 'Aucune demande avec ce statut.' : "Les demandes d'assistance apparaîtront ici."} /></Card> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {data.map((r) => (
            <Card key={r._id} className={`p-4 ${r.urgent && r.status !== 'CLOSED' ? 'ring-2 ring-red-500/60' : ''}`}>
              <div className="flex items-start gap-3">
                <Avatar name={`${r.memberId?.firstName ?? '?'} ${r.memberId?.lastName ?? ''}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{r.memberId?.firstName} {r.memberId?.lastName}</span>{r.urgent && <Badge tone="red">Urgent</Badge>}</div>
                  <div className="text-sm text-slate-500 mt-0.5">{CATS[r.category]} · {new Date(r.createdAt).toLocaleDateString('fr-FR')}</div>
                </div>
                <Badge tone={tone(r.status)}>{STATUS[r.status]}</Badge>
              </div>
              <div className="my-3"><Stepper status={r.status} /></div>
              <div className="flex flex-wrap items-center gap-2">
                {NEXT[r.status].map((s) => <Button key={s} size="sm" variant={s === 'REJECTED' ? 'secondary' : 'primary'} onClick={() => move(r._id, s)}>{STATUS[s]}</Button>)}
                <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setOpenId(r._id)}>Détails ({r.interventions.length})</Button>
              </div>
            </Card>))}
        </div>)}

      <Modal open={create} onClose={() => setCreate(false)} title="Nouvelle demande d'assistance">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Membre"><select name="memberId" required className={inputCls}><option value="">Choisir…</option>{members.data.map((m) => <option key={m._id} value={m._id}>{m.firstName} {m.lastName}</option>)}</select></Field>
          <Field label="Catégorie"><select name="category" className={inputCls}>{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Détails (facultatif)" hint="Notez seulement ce que la personne a accepté de partager."><textarea name="details" rows={3} className={inputCls} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setCreate(false)}>Annuler</Button><Button loading={busy}>Enregistrer</Button></div>
        </form>
      </Modal>

      <Modal open={!!current} onClose={() => setOpenId(null)} title={current ? `${current.memberId?.firstName} ${current.memberId?.lastName} · ${CATS[current.category]}` : ''} wide>
        {current && <div className="space-y-5">
          <Stepper status={current.status} />
          {current.details && <p className="text-sm rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3">{current.details}</p>}
          <section><h3 className="font-medium mb-2 flex items-center gap-2"><Icon name="calendar" className="w-4 h-4" />Interventions</h3>
            {!current.interventions.length ? <p className="text-sm text-slate-500">Aucune intervention enregistrée.</p> : (
              <ul className="space-y-2">{current.interventions.map((i: any, k: number) => (
                <li key={k} className="text-sm border-l-2 border-gold pl-3"><span className="text-xs text-slate-500">{new Date(i.at).toLocaleDateString('fr-FR')} · {KINDS[i.kind] ?? i.kind}</span><br />{i.note}</li>))}</ul>)}
          </section>
          {current.status !== 'CLOSED' && (
            <form onSubmit={note} className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <Field label="Type"><select name="kind" className={inputCls}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <div className="sm:col-span-2"><Field label="Note"><input name="note" required className={inputCls} /></Field></div>
              </div>
              <div className="flex justify-end"><Button icon="plus">Ajouter l'intervention</Button></div>
            </form>)}
        </div>}
      </Modal>
    </div>
  );
}
