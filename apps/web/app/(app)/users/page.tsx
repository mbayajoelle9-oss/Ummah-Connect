'use client';
import { FormEvent, useState } from 'react';
import { api, patch, post, useList, useMe } from '@/lib/client';
import { Avatar, Badge, Button, Card, Confirm, EmptyState, ErrorNote, Field, Modal, PageHeader, Skeleton, Switch, inputCls, useToast } from '@/lib/ui';
import { Icon } from '@/lib/icons';

const ROLE: Record<string, string> = { SUPER_ADMIN: 'Administrateur', IMAM: 'Imam', AGENT: 'Agent', SOCIAL: 'Assistance sociale' };
const ROLE_HINT: Record<string, string> = {
  SUPER_ADMIN: 'Administrateur : crée les mosquées et les comptes',
  IMAM: 'Imam : responsable d’une mosquée, gère son équipe',
  AGENT: 'Agent : membres et activités de sa mosquée',
  SOCIAL: 'Assistance sociale : demandes et suivi de sa mosquée',
};
const TONE: Record<string, 'green' | 'gold' | 'blue' | 'slate'> = { SUPER_ADMIN: 'gold', IMAM: 'green', AGENT: 'blue', SOCIAL: 'slate' };
const CREATABLE: Record<string, string[]> = { SUPER_ADMIN: ['IMAM', 'AGENT', 'SOCIAL', 'SUPER_ADMIN'], IMAM: ['AGENT', 'SOCIAL'] };

export default function Users() {
  const toast = useToast();
  const me = useMe();
  const { data, error, loading, reload } = useList<any>('users');
  const mosques = useList<any>('mosques');
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState('AGENT');
  const [busy, setBusy] = useState(false);
  const [toReset, setToReset] = useState<any>(null);
  const [secret, setSecret] = useState<{ phone: string; password: string } | null>(null);

  const allowed = me ? CREATABLE[me.role] ?? [] : [];
  const canManage = (u: any) => me?.role === 'SUPER_ADMIN' || (me?.role === 'IMAM' && ['AGENT', 'SOCIAL'].includes(u.role));

  function openCreate() { setRole(allowed.includes('IMAM') ? 'IMAM' : 'AGENT'); setOpen(true); }
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true);
    const phone = String(f.get('phone')).replace(/[\s.-]/g, '');
    try {
      const u = await post('users', {
        phone, role,
        ...(me?.role === 'SUPER_ADMIN' && role !== 'SUPER_ADMIN' && { mosqueId: f.get('mosqueId') }),
        ...(f.get('email') && { email: f.get('email') }),
        ...(f.get('password') && { password: f.get('password') }),
      });
      setOpen(false); reload();
      if (u.temporaryPassword) setSecret({ phone, password: u.temporaryPassword }); else toast('Compte créé.');
    } catch (err: any) {
      toast(err.message === 'Doublon' ? 'Ce numéro a déjà un compte.' : err.message === 'Validation' ? 'Vérifiez les champs (numéro au format +243…, mot de passe de 12 caractères minimum).' : err.message, 'err');
    }
    setBusy(false);
  }
  async function toggle(u: any, active: boolean) {
    try { await patch(`users/${u._id}`, { active }); toast(active ? 'Compte réactivé.' : 'Compte désactivé.'); reload(); } catch (e: any) { toast(e.message, 'err'); }
  }
  async function reset(u: any) {
    try { const r = await api(`users/${u._id}/reset-password`, { method: 'POST' }); setSecret({ phone: u.phone, password: r.temporaryPassword }); }
    catch (e: any) { toast(e.message, 'err'); }
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); toast('Copié.'); } catch { toast('Copie impossible : sélectionnez le texte à la main.', 'err'); }
  }

  if (me && !allowed.length) return <EmptyState icon="shield" title="Accès réservé" hint="Seuls l’administrateur et l’imam gèrent les comptes." />;

  return (
    <div>
      <PageHeader title="Utilisateurs" subtitle="Créez les comptes de votre équipe et choisissez ce que chacun peut faire. Un compte désactivé ne peut plus se connecter."
        action={<Button icon="userplus" onClick={openCreate}>Nouvel utilisateur</Button>} />
      <ErrorNote message={error} />
      <Card className="overflow-hidden">
        {loading ? <Skeleton /> : !data.length ? (
          <EmptyState icon="users" title="Aucun compte" action={<Button icon="userplus" onClick={openCreate}>Nouvel utilisateur</Button>} />
        ) : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500 bg-slate-50 dark:bg-slate-800/50"><tr>
              <th className="px-4 py-3 font-medium">Compte</th><th className="px-4 py-3 font-medium">Rôle</th>
              <th className="px-4 py-3 font-medium hidden md:table-cell">Mosquée</th><th className="px-4 py-3 font-medium text-center">Actif</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.map((u) => {
                const self = u._id === me?.id, manageable = canManage(u) && !self;
                return (
                  <tr key={u._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar name={ROLE[u.role] ?? u.role} />
                      <div><div className="font-medium">{u.phone} {self && <Badge>Vous</Badge>}</div>{u.email && <div className="text-xs text-slate-500">{u.email}</div>}</div></div></td>
                    <td className="px-4 py-3"><Badge tone={TONE[u.role] ?? 'slate'}>{ROLE[u.role] ?? u.role}</Badge></td>
                    <td className="px-4 py-3 hidden md:table-cell">{u.mosqueId?.name ?? <span className="text-slate-400">Toutes</span>}</td>
                    <td className="px-4 py-3 text-center"><span className={manageable ? '' : 'opacity-50 pointer-events-none'}><Switch checked={u.active} onChange={(v) => toggle(u, v)} label={`Compte actif : ${u.phone}`} /></span></td>
                    <td className="px-4 py-3 text-right">{manageable && <button onClick={() => setToReset(u)} aria-label={`Nouveau mot de passe provisoire pour ${u.phone}`} title="Nouveau mot de passe provisoire" className="p-2 rounded-lg text-slate-400 hover:text-brand hover:bg-brand-tint dark:hover:bg-slate-800"><Icon name="key" className="w-4 h-4" /></button>}</td>
                  </tr>);
              })}
            </tbody></table></div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Nouvel utilisateur">
        <form onSubmit={create} className="space-y-4">
          <Field label="Téléphone (identifiant de connexion)" hint="Format international, ex. +243812345678"><input name="phone" required pattern="\+[\d\s.\-]{9,18}" inputMode="tel" placeholder="+243…" className={inputCls} /></Field>
          <Field label="Rôle" hint={ROLE_HINT[role]}>
            <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls}>{allowed.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select>
          </Field>
          {me?.role === 'SUPER_ADMIN' && role !== 'SUPER_ADMIN' && (
            <Field label="Mosquée" hint={!mosques.data.length ? "Créez d'abord une mosquée dans l'onglet Mosquées." : undefined}>
              <select name="mosqueId" required defaultValue="" className={inputCls}><option value="" disabled>Choisir une mosquée</option>{mosques.data.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}</select>
            </Field>
          )}
          {me?.role === 'IMAM' && me.mosque && <p className="text-sm text-slate-500">Le compte sera rattaché à <strong>{me.mosque.name}</strong>.</p>}
          <Field label="Email (facultatif)"><input name="email" type="email" className={inputCls} /></Field>
          <Field label="Mot de passe (facultatif)" hint="Laissez vide : un mot de passe provisoire sûr sera généré et affiché une seule fois."><input name="password" type="text" minLength={12} autoComplete="off" placeholder="12 caractères minimum" className={inputCls} /></Field>
          <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Annuler</Button><Button loading={busy}>Créer le compte</Button></div>
        </form>
      </Modal>

      <Confirm open={!!toReset} title="Nouveau mot de passe provisoire" confirmLabel="Générer"
        message={`L’ancien mot de passe de ${toReset?.phone ?? ''} cessera de fonctionner. Le nouveau sera affiché une seule fois.`}
        onConfirm={() => reset(toReset)} onClose={() => setToReset(null)} />

      <Modal open={!!secret} onClose={() => setSecret(null)} title="Mot de passe provisoire">
        <p className="text-sm text-slate-600 dark:text-slate-300">Transmettez ces identifiants à la personne par un canal sûr. Ce mot de passe ne sera plus affichable ; elle devra le remplacer dès sa première connexion (menu « Changer mon mot de passe »).</p>
        <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800 p-4 space-y-2 text-sm">
          <div className="flex justify-between gap-3"><span className="text-slate-500">Identifiant</span><span className="font-medium">{secret?.phone}</span></div>
          <div className="flex justify-between items-center gap-3"><span className="text-slate-500">Mot de passe</span>
            <span className="flex items-center gap-2"><code className="font-mono font-semibold text-base select-all">{secret?.password}</code>
              <button onClick={() => copy(secret!.password)} aria-label="Copier le mot de passe" className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"><Icon name="copy" className="w-4 h-4" /></button></span></div>
        </div>
        <div className="flex justify-end mt-5"><Button onClick={() => setSecret(null)}>J’ai noté le mot de passe</Button></div>
      </Modal>
    </div>
  );
}
