'use client';
import { useState } from 'react';
import { post, useList } from '@/lib/client';

const REASONS: Record<string, string> = { TRAVEL: 'Voyage', WORK: 'Indisponibilité professionnelle', FAMILY: 'Raisons familiales', NEED_HELP: "Besoin d'assistance", OTHER: 'Autre raison', PREFER_NOT_SAY: 'Préfère ne pas répondre' };

export default function FollowUp() {
  const el = useList<any>('followup/eligible');
  const hist = useList<any>('followup');
  const [sel, setSel] = useState<string[]>([]);
  const [msg, setMsg] = useState('');

  async function send() {
    try { const r = await post('followup/send', { memberIds: sel }); setMsg(`${r.sent} message(s) bienveillant(s) mis en file d'envoi.`); setSel([]); el.reload(); hist.reload(); }
    catch (e: any) { setMsg(e.message); }
  }
  async function report(id: string) {
    const text = prompt('Compte rendu du contact :'); if (!text) return;
    await post(`followup/${id}/report`, { report: text }); hist.reload();
  }
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold text-emerald">Suivi communautaire</h2>
      <p className="text-sm bg-gold/20 rounded p-3">
        Uniquement les membres ayant accepté le suivi et les SMS. Aucun score, aucune sanction : le message est une prise de nouvelles. Les motifs sont facultatifs et donnés volontairement.
      </p>
      <section className="bg-white rounded-xl p-4 shadow-sm">
        <h3 className="font-medium mb-2">Membres à qui écrire</h3>
        {el.error && <p className="text-red-700">{el.error}</p>}
        {!el.loading && !el.data.length && <p className="text-sm text-slate-500">Personne pour le moment.</p>}
        <ul className="divide-y text-sm">
          {el.data.map((m) => (
            <li key={m.id} className="py-2"><label><input type="checkbox" checked={sel.includes(m.id)} onChange={(e) => setSel(e.target.checked ? [...sel, m.id] : sel.filter((x) => x !== m.id))} /> {m.firstName} {m.lastName}</label></li>
          ))}
        </ul>
        <button disabled={!sel.length} onClick={send} className="mt-3 bg-emerald text-ivory rounded px-4 py-2 disabled:opacity-50">Envoyer le message bienveillant par SMS</button>
        {msg && <p className="text-sm mt-2" role="status">{msg}</p>}
      </section>
      <section className="bg-white rounded-xl p-4 shadow-sm">
        <h3 className="font-medium mb-2">Historique</h3>
        <ul className="divide-y text-sm">
          {hist.data.map((f) => (
            <li key={f._id} className="py-2 flex justify-between gap-4">
              <span>{f.memberId?.firstName} {f.memberId?.lastName} · {new Date(f.sentAt).toLocaleDateString('fr-FR')} · {f.reason ? REASONS[f.reason] : 'pas de réponse'}{f.report && ` · ${f.report}`}</span>
              <button className="text-emerald whitespace-nowrap" onClick={() => report(f._id)}>Compte rendu</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
