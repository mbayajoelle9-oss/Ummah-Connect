'use client';
import { FormEvent, useState } from 'react';
import { post, useList } from '@/lib/client';

const CATS: Record<string, string> = { PRAYER: 'Prière', JUMUAH: "Jumu'ah", RAMADAN: 'Ramadan', EID: 'Aïd', CONFERENCE: 'Conférence', TEACHING: 'Enseignement', YOUTH: 'Jeunesse', GATHERING: 'Rencontre', CHARITY: 'Caritatif' };
const input = 'border rounded px-3 py-2 w-full';

export default function Events() {
  const { data, error, loading, reload } = useList<any>('events');
  const members = useList<any>('members');
  const [msg, setMsg] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    try {
      await post('events', {
        category: f.get('category'), title: f.get('title'), startsAt: new Date(String(f.get('startsAt'))).toISOString(),
        ...(f.get('location') && { location: f.get('location') }), ...(f.get('responsible') && { responsible: f.get('responsible') }),
        ...(f.get('capacity') && { capacity: Number(f.get('capacity')) }), registrationOpen: f.get('reg') === 'on',
      });
      form.reset(); setMsg('Activité créée.'); reload();
    } catch (err: any) { setMsg(err.message); }
  }
  // Présence volontaire : enregistrée uniquement avec l'accord du membre présent.
  async function attend(eventId: string, memberId: string) {
    try { await post(`events/${eventId}/attendance`, { memberId, method: 'MANUAL_WITH_CONSENT' }); setMsg('Présence enregistrée.'); } catch (err: any) { setMsg(err.message); }
  }
  async function register(eventId: string, memberId: string) {
    try { await post(`events/${eventId}/register`, { memberId }); setMsg('Inscription enregistrée.'); } catch (err: any) { setMsg(err.message); }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold text-emerald">Activités</h2>
      <form onSubmit={create} className="bg-white rounded-xl p-4 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
        <select name="category" className={input} aria-label="Catégorie">{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input name="title" required placeholder="Titre" className={input} aria-label="Titre" />
        <input name="startsAt" type="datetime-local" required className={input} aria-label="Date et heure" />
        <input name="location" placeholder="Lieu" className={input} aria-label="Lieu" />
        <input name="responsible" placeholder="Responsable" className={input} aria-label="Responsable" />
        <input name="capacity" type="number" min={1} placeholder="Capacité (facultatif)" className={input} aria-label="Capacité" />
        <label className="text-sm"><input type="checkbox" name="reg" /> Inscriptions ouvertes</label>
        <button className="bg-emerald text-ivory rounded py-2 md:col-span-2">Créer l'activité</button>
      </form>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      {error && <p className="text-red-700">{error}</p>}
      <div className="space-y-3">
        {loading && <p>Chargement…</p>}
        {data.map((ev) => (
          <div key={ev._id} className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-medium">{ev.title} <span className="text-xs bg-gold/30 px-2 rounded">{CATS[ev.category]}</span></div>
                <div className="text-sm text-slate-500">{new Date(ev.startsAt).toLocaleString('fr-FR')} {ev.location && `· ${ev.location}`} {ev.capacity && `· ${ev.capacity} places`}</div>
              </div>
              <button className="text-sm text-emerald underline" onClick={() => setOpen(open === ev._id ? null : ev._id)}>{open === ev._id ? 'Fermer' : 'Présences / inscriptions'}</button>
            </div>
            {open === ev._id && (
              <ul className="mt-3 divide-y text-sm max-h-64 overflow-auto">
                {members.data.map((m) => (
                  <li key={m._id} className="py-2 flex justify-between"><span>{m.firstName} {m.lastName}</span>
                    <span className="space-x-3">
                      {ev.registrationOpen && <button className="text-emerald" onClick={() => register(ev._id, m._id)}>Inscrire</button>}
                      <button className="text-emerald" onClick={() => attend(ev._id, m._id)}>Présent (accord du membre)</button>
                    </span></li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
