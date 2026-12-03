'use client';
import { FormEvent, useState } from 'react';
import { patch, post, useList } from '@/lib/client';

const CATS: Record<string, string> = { FOOD: 'Alimentaire', MEDICAL: 'Médicale', SCHOOL: 'Scolaire', FINANCIAL: 'Financière', ORPHAN: 'Orphelins', WIDOW: 'Veuves', FAMILY: 'Accompagnement familial', PROFESSIONAL: 'Professionnelle', EMERGENCY: 'Urgence' };
const STATUS: Record<string, string> = { SUBMITTED: 'Soumise', RECEIVED: 'Reçue', EVALUATED: 'Évaluée', VALIDATED: 'Validée', ASSIGNED: 'Attribuée', FOLLOWED: 'Suivie', CLOSED: 'Clôturée', REFERRED: 'Orientée', REJECTED: 'Refusée' };
const NEXT: Record<string, string[]> = { SUBMITTED: ['RECEIVED'], RECEIVED: ['EVALUATED'], EVALUATED: ['VALIDATED', 'REFERRED', 'REJECTED'], VALIDATED: ['ASSIGNED'], ASSIGNED: ['FOLLOWED', 'CLOSED'], FOLLOWED: ['CLOSED'], REFERRED: ['CLOSED'], REJECTED: ['CLOSED'], CLOSED: [] };
const KINDS: Record<string, string> = { VISIT: 'Visite', DISTRIBUTION: 'Distribution', CALL: 'Appel', REFERRAL: 'Orientation', OTHER: 'Autre' };
const input = 'border rounded px-3 py-2 w-full';

export default function Social() {
  const [filter, setFilter] = useState('');
  const { data, error, loading, reload } = useList<any>(`social${filter ? `?status=${filter}` : ''}`);
  const members = useList<any>('members');
  const [msg, setMsg] = useState('');

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    try { await post('social', { memberId: f.get('memberId'), category: f.get('category'), details: f.get('details') || undefined }); form.reset(); setMsg('Demande enregistrée avec l\'accord du membre.'); reload(); }
    catch (err: any) { setMsg(err.message); }
  }
  async function move(id: string, status: string) { try { await patch(`social/${id}/status`, { status }); reload(); } catch (e: any) { setMsg(e.message); } }
  async function addNote(id: string) {
    const note = prompt('Note d\'intervention (visite, distribution…) :'); if (!note) return;
    const kind = (prompt(`Type : ${Object.keys(KINDS).join(', ')}`, 'VISIT') || 'OTHER').toUpperCase();
    try { await post(`social/${id}/interventions`, { note, kind }); reload(); } catch (e: any) { setMsg(e.message); }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold text-emerald">Assistance sociale</h2>
      <p className="text-sm bg-gold/20 rounded p-3">Données confidentielles, séparées de la fréquentation. Chaque consultation est journalisée.</p>
      <form onSubmit={create} className="bg-white rounded-xl p-4 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
        <select name="memberId" required className={input} aria-label="Membre"><option value="">Membre…</option>{members.data.map((m) => <option key={m._id} value={m._id}>{m.firstName} {m.lastName}</option>)}</select>
        <select name="category" className={input} aria-label="Catégorie">{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input name="details" placeholder="Détails (facultatif)" className={input} aria-label="Détails" />
        <button className="bg-emerald text-ivory rounded py-2 md:col-span-3">Enregistrer la demande</button>
      </form>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border rounded px-3 py-2" aria-label="Filtrer par statut">
        <option value="">Tous les statuts</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      {error && <p className="text-red-700">{error}</p>}
      {loading && <p>Chargement…</p>}
      <div className="space-y-3">
        {data.map((r) => (
          <div key={r._id} className={`bg-white rounded-xl p-4 shadow-sm ${r.urgent ? 'border-l-4 border-red-600' : ''}`}>
            <div className="flex justify-between flex-wrap gap-2">
              <div><span className="font-medium">{r.memberId?.firstName} {r.memberId?.lastName}</span> · {CATS[r.category]} · <span className="text-xs bg-gold/30 px-2 rounded">{STATUS[r.status]}</span></div>
              <div className="space-x-2 text-sm">
                {NEXT[r.status].map((s) => <button key={s} onClick={() => move(r._id, s)} className="border border-emerald text-emerald rounded px-2 py-1">→ {STATUS[s]}</button>)}
                <button onClick={() => addNote(r._id)} className="text-emerald underline">+ Intervention</button>
              </div>
            </div>
            {r.details && <p className="text-sm mt-2">{r.details}</p>}
            {!!r.interventions.length && <ul className="text-xs text-slate-600 mt-2 list-disc pl-5">{r.interventions.map((i: any, k: number) => <li key={k}>{new Date(i.at).toLocaleDateString('fr-FR')} · {KINDS[i.kind] ?? i.kind} · {i.note}</li>)}</ul>}
          </div>
        ))}
      </div>
    </div>
  );
}
