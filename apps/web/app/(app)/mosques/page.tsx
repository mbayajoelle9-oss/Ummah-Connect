'use client';
import { FormEvent, useMemo, useState } from 'react';
import { patch, post, useList, useMe } from '@/lib/client';
import { Badge, Button, Card, EmptyState, ErrorNote, Field, Modal, PageHeader, Skeleton, inputCls, useToast } from '@/lib/ui';
import { Icon } from '@/lib/icons';
import MosqueMap from '@/lib/MosqueMap';

type Mosque = {
  _id: string; name: string; city?: string; commune?: string; address?: string; phone?: string;
  lat?: number | null; lng?: number | null; estimatedFaithful?: number | null;
  stats: { members: number; newcomers: number; users: number };
};
const EMPTY = { name: '', city: '', commune: '', address: '', phone: '', estimatedFaithful: '', lat: '', lng: '' };
const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));
const hasPos = (m: Mosque) => m.lat != null && m.lng != null;
const fmt = (n: number) => n.toLocaleString('fr-FR');

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-3xl font-semibold text-brand dark:text-gold mt-1">{value}</p>
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </Card>
  );
}

export default function Mosques() {
  const toast = useToast();
  const me = useMe();
  const isAdmin = me?.role === 'SUPER_ADMIN';
  const { data, error, loading, reload } = useList<Mosque>('mosques');
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<Mosque | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);

  const points = useMemo(() => data.filter(hasPos).map((m) => ({
    id: m._id, name: m.name, lat: m.lat as number, lng: m.lng as number,
    label: `${fmt(m.stats.members)} fidèle${m.stats.members > 1 ? 's' : ''} inscrit${m.stats.members > 1 ? 's' : ''}`,
  })), [data]);
  const totals = useMemo(() => ({
    members: data.reduce((a, m) => a + m.stats.members, 0),
    estimated: data.reduce((a, m) => a + (m.estimatedFaithful ?? 0), 0),
  }), [data]);

  const lat = num(form.lat), lng = num(form.lng);
  const picked = lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setPos = (la: number, ln: number) => setForm((f) => ({ ...f, lat: String(la), lng: String(ln) }));

  function openForm(m: Mosque | 'new') {
    setEditing(m); setSearch('');
    setForm(m === 'new' ? EMPTY : {
      name: m.name, city: m.city ?? '', commune: m.commune ?? '', address: m.address ?? '', phone: m.phone ?? '',
      estimatedFaithful: m.estimatedFaithful != null ? String(m.estimatedFaithful) : '', lat: m.lat != null ? String(m.lat) : '', lng: m.lng != null ? String(m.lng) : '',
    });
  }
  function useMyPosition() {
    if (!navigator.geolocation) return toast("La géolocalisation n'est pas disponible sur cet appareil.", 'err');
    navigator.geolocation.getCurrentPosition(
      (p) => setPos(+p.coords.latitude.toFixed(6), +p.coords.longitude.toFixed(6)),
      () => toast('Position refusée ou indisponible. Cliquez directement sur la carte.', 'err'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }
  async function findAddress() {
    if (!search.trim()) return;
    setSearching(true);
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fr&q=${encodeURIComponent(search.trim())}`);
      const [hit] = await r.json();
      if (hit) setPos(+(+hit.lat).toFixed(6), +(+hit.lon).toFixed(6)); else toast('Adresse introuvable. Cliquez sur la carte pour placer le repère.', 'err');
    } catch { toast('Recherche indisponible. Cliquez sur la carte pour placer le repère.', 'err'); }
    setSearching(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if ((lat === null) !== (lng === null) || (lat !== null && !picked)) return toast('Coordonnées invalides : renseignez la latitude et la longitude (ou aucune des deux).', 'err');
    const est = num(form.estimatedFaithful);
    if (est !== null && (!Number.isFinite(est) || est < 0)) return toast('Le nombre estimé de fidèles est invalide.', 'err');
    const body = {
      name: form.name.trim(), city: form.city.trim(), commune: form.commune.trim(), address: form.address.trim(), phone: form.phone.trim(),
      estimatedFaithful: est === null ? null : Math.round(est), lat, lng,
    };
    setBusy(true);
    try {
      if (editing === 'new') await post('mosques', body); else await patch(`mosques/${(editing as Mosque)._id}`, body);
      toast(editing === 'new' ? 'Mosquée créée.' : 'Mosquée mise à jour.'); setEditing(null); reload();
    } catch (err: any) { toast(err.message === 'Validation' ? 'Vérifiez les champs saisis.' : err.message, 'err'); }
    setBusy(false);
  }

  return (
    <div>
      <PageHeader
        title={isAdmin ? 'Mosquées' : 'Ma mosquée'}
        subtitle="Effectifs réels (membres inscrits), estimation des fidèles et position sur la carte."
        action={isAdmin && <Button icon="plus" onClick={() => openForm('new')}>Nouvelle mosquée</Button>}
      />
      <ErrorNote message={error} />

      {!loading && data.length > 0 && (
        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <Stat label={isAdmin ? 'Mosquées' : 'Membres inscrits'} value={fmt(isAdmin ? data.length : totals.members)} />
          {isAdmin && <Stat label="Fidèles inscrits" value={fmt(totals.members)} hint="Membres enregistrés dans la plateforme" />}
          <Stat label="Fidèles estimés" value={totals.estimated ? fmt(totals.estimated) : '—'} hint={totals.estimated ? `${Math.round((100 * totals.members) / totals.estimated)} % sont inscrits` : "Renseignez l'estimation de chaque mosquée"} />
        </div>
      )}

      <Card className="p-4 mb-6">
        <MosqueMap points={points} selectedId={selected} height={340} />
        {!loading && data.length > 0 && !points.length && <p className="text-sm text-slate-500 mt-3">Aucune mosquée n&apos;est encore localisée. Modifiez une mosquée pour placer son repère.</p>}
      </Card>

      <Card className="overflow-hidden">
        {loading ? <Skeleton /> : !data.length ? (
          <EmptyState icon="pin" title="Aucune mosquée" hint={isAdmin ? 'Créez la première mosquée de la plateforme.' : "Votre compte n'est rattaché à aucune mosquée."} action={isAdmin && <Button icon="plus" onClick={() => openForm('new')}>Nouvelle mosquée</Button>} />
        ) : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500 bg-slate-50 dark:bg-slate-800/50"><tr>
              <th className="px-4 py-3 font-medium">Mosquée</th><th className="px-4 py-3 font-medium">Inscrits</th>
              <th className="px-4 py-3 font-medium hidden md:table-cell">Estimés</th><th className="px-4 py-3 font-medium hidden lg:table-cell">Comptes</th>
              <th className="px-4 py-3 font-medium">Position</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.map((m) => (
                <tr key={m._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-medium">{m.name}</div>
                    <div className="text-xs text-slate-500">{[m.address, m.commune, m.city].filter(Boolean).join(', ') || 'Adresse non renseignée'}</div>
                  </td>
                  <td className="px-4 py-3"><span className="font-medium">{fmt(m.stats.members)}</span>{m.stats.newcomers > 0 && <span className="ml-2"><Badge tone="gold">{m.stats.newcomers} nouveau{m.stats.newcomers > 1 ? 'x' : ''}</Badge></span>}</td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {m.estimatedFaithful ? <div><span>{fmt(m.estimatedFaithful)}</span>
                      <div className="mt-1 h-1.5 w-24 rounded-full bg-slate-100 dark:bg-slate-800" title={`${Math.round((100 * m.stats.members) / m.estimatedFaithful)} % inscrits`}>
                        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (100 * m.stats.members) / m.estimatedFaithful)}%` }} /></div></div> : <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">{m.stats.users}</td>
                  <td className="px-4 py-3">
                    {hasPos(m) ? (
                      <div className="flex items-center gap-1">
                        <button onClick={() => { setSelected(null); setTimeout(() => setSelected(m._id), 0); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="inline-flex items-center gap-1 text-brand dark:text-gold hover:underline"><Icon name="pin" className="w-4 h-4" />Voir</button>
                        <a href={`https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lng}`} target="_blank" rel="noopener noreferrer" aria-label={`Itinéraire vers ${m.name}`} className="p-1.5 rounded-lg text-slate-400 hover:text-brand hover:bg-brand-tint dark:hover:bg-slate-800"><Icon name="external" className="w-4 h-4" /></a>
                      </div>
                    ) : <Badge tone="gold">À localiser</Badge>}
                  </td>
                  <td className="px-4 py-3 text-right"><Button size="sm" variant="secondary" onClick={() => openForm(m)}>Modifier</Button></td>
                </tr>))}
            </tbody></table></div>
        )}
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Nouvelle mosquée' : 'Modifier la mosquée'} wide>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Nom de la mosquée"><input required minLength={2} value={form.name} onChange={set('name')} className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Ville"><input value={form.city} onChange={set('city')} placeholder="Kinshasa" className={inputCls} /></Field>
            <Field label="Commune ou quartier"><input value={form.commune} onChange={set('commune')} className={inputCls} /></Field>
          </div>
          <Field label="Adresse"><input value={form.address} onChange={set('address')} placeholder="Avenue, numéro, repère…" className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Téléphone de la mosquée"><input value={form.phone} onChange={set('phone')} inputMode="tel" className={inputCls} /></Field>
            <Field label="Nombre estimé de fidèles" hint="Les inscrits réels sont comptés automatiquement."><input type="number" min={0} value={form.estimatedFaithful} onChange={set('estimatedFaithful')} className={inputCls} /></Field>
          </div>

          <div>
            <span className="block text-sm font-medium mb-1.5">Position sur la carte</span>
            <div className="flex flex-wrap gap-2 mb-3">
              <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); findAddress(); } }}
                placeholder="Rechercher une adresse ou un lieu" aria-label="Rechercher une adresse" className={`${inputCls} flex-1 min-w-[200px]`} />
              <Button type="button" variant="secondary" loading={searching} icon="search" onClick={findAddress}>Rechercher</Button>
              <Button type="button" variant="secondary" icon="locate" onClick={useMyPosition}>Ma position</Button>
            </div>
            <MosqueMap picked={picked} onPick={setPos} height={280} />
            <p className="text-xs text-slate-500 mt-2">Cliquez sur la carte pour placer le repère, puis glissez-le pour l&apos;ajuster.</p>
            <div className="grid grid-cols-2 gap-4 mt-3">
              <Field label="Latitude"><input value={form.lat} onChange={set('lat')} inputMode="decimal" placeholder="-4.325" className={inputCls} /></Field>
              <Field label="Longitude"><input value={form.lng} onChange={set('lng')} inputMode="decimal" placeholder="15.322" className={inputCls} /></Field>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="secondary" onClick={() => setEditing(null)}>Annuler</Button><Button loading={busy}>Enregistrer</Button></div>
        </form>
      </Modal>
    </div>
  );
}
