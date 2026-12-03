'use client';
import { useState } from 'react';
import { post, useList } from '@/lib/client';
import { Avatar, Badge, Button, Card, EmptyState, ErrorNote, Field, Modal, PageHeader, Skeleton, inputCls, useToast } from '@/lib/ui';
import { Icon } from '@/lib/icons';

const REASONS: Record<string, string> = { TRAVEL: 'Voyage', WORK: 'Indisponibilité professionnelle', FAMILY: 'Raisons familiales', NEED_HELP: "Besoin d'assistance", OTHER: 'Autre raison', PREFER_NOT_SAY: 'Préfère ne pas répondre' };

export default function FollowUp() {
  const toast = useToast();
  const el = useList<any>('followup/eligible');
  const hist = useList<any>('followup');
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<any>(null);

  async function send() {
    setBusy(true);
    try { const r = await post('followup/send', { memberIds: sel }); toast(`${r.sent} message(s) mis en file d'envoi.`); setSel([]); el.reload(); hist.reload(); } catch (e: any) { toast(e.message, 'err'); }
    setBusy(false);
  }
  async function saveReport(text: string) {
    try { await post(`followup/${report._id}/report`, { report: text }); toast('Compte rendu enregistré.'); setReport(null); hist.reload(); } catch (e: any) { toast(e.message, 'err'); }
  }
  return (
    <div>
      <PageHeader title="Suivi communautaire" subtitle="Une simple prise de nouvelles, uniquement pour les membres qui l'ont acceptée." />
      <div className="rounded-xl bg-gold-soft dark:bg-gold/10 text-amber-900 dark:text-gold text-sm px-4 py-3 mb-6 flex gap-3"><Icon name="shield" className="shrink-0 mt-0.5" />
        <p>Aucun score, aucune sanction, aucune justification exigée. Le motif est facultatif et donné librement par le membre, qui peut désactiver ce suivi à tout moment.</p></div>
      <ErrorNote message={el.error || hist.error} />
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h2 className="font-medium mb-1">Membres à qui écrire</h2><p className="text-xs text-slate-500 mb-3">Inscrits à des activités récentes, absents des dernières, avec accord pour le suivi et les SMS.</p>
          {el.loading ? <Skeleton rows={3} /> : !el.data.length ? <EmptyState icon="heart" title="Personne pour le moment" hint="Tout le monde est à jour." /> : (
            <>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {el.data.map((m) => (
                  <li key={m.id}><label className="flex items-center gap-3 py-2.5 cursor-pointer"><input type="checkbox" className="rounded text-brand" checked={sel.includes(m.id)} onChange={(e) => setSel(e.target.checked ? [...sel, m.id] : sel.filter((x) => x !== m.id))} />
                    <Avatar name={`${m.firstName} ${m.lastName}`} /><span className="text-sm">{m.firstName} {m.lastName}</span></label></li>))}
              </ul>
              <Button className="mt-4 w-full" icon="send" disabled={!sel.length} loading={busy} onClick={send}>Envoyer le message bienveillant ({sel.length})</Button>
            </>)}
        </Card>
        <Card className="p-5">
          <h2 className="font-medium mb-3">Historique</h2>
          {hist.loading ? <Skeleton rows={3} /> : !hist.data.length ? <EmptyState icon="mail" title="Aucun message envoyé" /> : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {hist.data.map((f) => (
                <li key={f._id} className="py-3 flex items-start gap-3"><Avatar name={`${f.memberId?.firstName ?? '?'} ${f.memberId?.lastName ?? ''}`} />
                  <div className="flex-1 min-w-0 text-sm"><div className="font-medium">{f.memberId?.firstName} {f.memberId?.lastName}</div>
                    <div className="text-xs text-slate-500">{new Date(f.sentAt).toLocaleDateString('fr-FR')} · {f.reason ? <Badge tone={f.reason === 'NEED_HELP' ? 'red' : 'green'}>{REASONS[f.reason]}</Badge> : 'pas encore de réponse'}</div>
                    {f.report && <p className="mt-1 text-slate-600 dark:text-slate-300">{f.report}</p>}</div>
                  <Button variant="ghost" size="sm" onClick={() => setReport(f)}>Compte rendu</Button></li>))}
            </ul>)}
        </Card>
      </div>
      <Modal open={!!report} onClose={() => setReport(null)} title="Compte rendu du contact">
        <form onSubmit={(e) => { e.preventDefault(); saveReport(String(new FormData(e.currentTarget).get('text'))); }} className="space-y-4">
          <Field label="Résumé de l'échange" hint="Restez factuel et respectueux ; n'y notez rien que la personne n'ait choisi de partager."><textarea name="text" required rows={4} defaultValue={report?.report ?? ''} className={inputCls} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setReport(null)}>Annuler</Button><Button>Enregistrer</Button></div>
        </form>
      </Modal>
    </div>
  );
}
