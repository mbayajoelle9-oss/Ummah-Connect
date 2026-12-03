'use client';
import { FormEvent, useState } from 'react';
import { post, api, useList } from '@/lib/client';

const input = 'border rounded px-3 py-2 w-full';
export default function Members() {
  const [q, setQ] = useState('');
  const [newcomers, setNewcomers] = useState(false);
  const { data, error, loading, reload } = useList<any>(`members?${new URLSearchParams({ ...(q && { q }), ...(newcomers && { newcomers: 'true' }) })}`);
  const [msg, setMsg] = useState('');

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget; const f = new FormData(form);
    try {
      await post('members', {
        firstName: f.get('firstName'), lastName: f.get('lastName'), phone: f.get('phone'),
        ...(f.get('commune') && { commune: f.get('commune') }), locale: f.get('locale'),
        smsConsent: f.get('sms') === 'on', followUpConsent: f.get('followup') === 'on',
      });
      form.reset(); setMsg('Membre enregistré.'); reload();
    } catch (err: any) { setMsg(err.message); }
  }
  async function consent(id: string, type: string, granted: boolean) { await post(`members/${id}/consents`, { type, granted }); reload(); }
  async function remove(id: string) {
    if (!confirm('Anonymiser ce membre ? Cette action est irréversible.')) return;
    await api(`members/${id}`, { method: 'DELETE' }); reload();
  }
  const has = (m: any, t: string) => [...m.consents].filter((c: any) => c.type === t).sort((a: any, b: any) => +new Date(b.at) - +new Date(a.at))[0]?.granted === true;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold text-emerald">Membres</h2>
      <form onSubmit={create} className="bg-white rounded-xl p-4 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
        <input name="firstName" required placeholder="Prénom" className={input} aria-label="Prénom" />
        <input name="lastName" required placeholder="Nom" className={input} aria-label="Nom" />
        <input name="phone" required placeholder="Téléphone +243…" className={input} aria-label="Téléphone" />
        <input name="commune" placeholder="Commune (facultatif)" className={input} aria-label="Commune" />
        <select name="locale" className={input} aria-label="Langue"><option value="fr">Français</option><option value="ar">العربية</option><option value="en">English</option><option value="ln">Lingala</option><option value="sw">Swahili</option></select>
        <div className="flex flex-col text-sm gap-1">
          <label><input type="checkbox" name="sms" /> Accepte les SMS</label>
          <label><input type="checkbox" name="followup" /> Accepte le suivi bienveillant</label>
        </div>
        <button className="bg-emerald text-ivory rounded py-2 md:col-span-3">Enregistrer le membre</button>
        {msg && <p className="md:col-span-3 text-sm">{msg}</p>}
      </form>

      <div className="flex gap-3 items-center">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher nom ou téléphone" className={`${input} max-w-xs`} aria-label="Recherche" />
        <label className="text-sm"><input type="checkbox" checked={newcomers} onChange={(e) => setNewcomers(e.target.checked)} /> Nouveaux uniquement</label>
      </div>
      {error && <p className="text-red-700">{error}</p>}
      <table className="w-full bg-white rounded-xl shadow-sm text-sm">
        <thead className="text-left text-slate-500"><tr><th className="p-3">Nom</th><th>Téléphone</th><th>Langue</th><th>SMS</th><th>Suivi</th><th /></tr></thead>
        <tbody>
          {loading && <tr><td className="p-3" colSpan={6}>Chargement…</td></tr>}
          {!loading && !data.length && <tr><td className="p-3" colSpan={6}>Aucun membre.</td></tr>}
          {data.map((m) => (
            <tr key={m._id} className="border-t">
              <td className="p-3">{m.firstName} {m.lastName}{m.isNewcomer && <span className="ml-2 text-xs bg-gold/30 px-2 rounded">nouveau</span>}</td>
              <td>{m.phone}</td><td>{m.locale}</td>
              <td><input type="checkbox" checked={has(m, 'SMS')} onChange={(e) => consent(m._id, 'SMS', e.target.checked)} aria-label="Consentement SMS" /></td>
              <td><input type="checkbox" checked={has(m, 'FOLLOW_UP')} onChange={(e) => consent(m._id, 'FOLLOW_UP', e.target.checked)} aria-label="Consentement suivi" /></td>
              <td><button onClick={() => remove(m._id)} className="text-red-700 text-xs">Anonymiser</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
