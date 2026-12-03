'use client';
import { FormEvent, useState } from 'react';
import { api, post, useList } from '@/lib/client';
import { Avatar, Badge, Button, Card, Confirm, EmptyState, ErrorNote, Field, Modal, PageHeader, Skeleton, Switch, inputCls, useDebounced, useToast } from '@/lib/ui';
import { Icon } from '@/lib/icons';

const LANGS: Record<string, string> = { fr: 'Français', ar: 'العربية', en: 'English', ln: 'Lingala', sw: 'Swahili' };
const has = (m: any, t: string) => [...m.consents].filter((c: any) => c.type === t).sort((a: any, b: any) => +new Date(b.at) - +new Date(a.at))[0]?.granted === true;

export default function Members() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [newcomers, setNewcomers] = useState(false);
  const dq = useDebounced(q);
  const { data, error, loading, reload } = useList<any>(`members?${new URLSearchParams({ ...(dq && { q: dq }), ...(newcomers && { newcomers: 'true' }) })}`);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<any>(null);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true);
    try {
      await post('members', {
        firstName: f.get('firstName'), lastName: f.get('lastName'), phone: f.get('phone'), locale: f.get('locale'),
        ...(f.get('commune') && { commune: f.get('commune') }), smsConsent: f.get('sms') === 'on', followUpConsent: f.get('followup') === 'on',
      });
      toast('Membre enregistré.'); setOpen(false); reload();
    } catch (err: any) { toast(err.message.includes('Doublon') ? 'Ce numéro est déjà enregistré.' : err.message, 'err'); }
    setBusy(false);
  }
  async function consent(id: string, type: string, granted: boolean) {
    try { await post(`members/${id}/consents`, { type, granted }); toast(granted ? 'Consentement enregistré.' : 'Consentement retiré.'); reload(); } catch (e: any) { toast(e.message, 'err'); }
  }
  async function anonymize(m: any) {
    try { await api(`members/${m._id}`, { method: 'DELETE' }); toast('Membre anonymisé.'); reload(); } catch (e: any) { toast(e.message, 'err'); }
  }

  return (
    <div>
      <PageHeader title="Membres" subtitle="Inscription volontaire. Chaque consentement peut être retiré à tout moment." action={<Button icon="plus" onClick={() => setOpen(true)}>Nouveau membre</Button>} />
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un nom ou un numéro" aria-label="Recherche" className={`${inputCls} pl-9`} />
        </div>
        <label className="flex items-center gap-2 text-sm"><Switch checked={newcomers} onChange={setNewcomers} label="Nouveaux uniquement" />Nouveaux uniquement</label>
      </div>
      <ErrorNote message={error} />
      <Card className="overflow-hidden">
        {loading ? <Skeleton /> : !data.length ? (
          <EmptyState icon="users" title="Aucun membre trouvé" hint={q ? 'Essayez une autre recherche.' : 'Ajoutez le premier membre de la communauté.'} action={!q && <Button icon="plus" onClick={() => setOpen(true)}>Nouveau membre</Button>} />
        ) : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500 bg-slate-50 dark:bg-slate-800/50"><tr>
              <th className="px-4 py-3 font-medium">Membre</th><th className="px-4 py-3 font-medium hidden md:table-cell">Téléphone</th><th className="px-4 py-3 font-medium hidden lg:table-cell">Langue</th>
              <th className="px-4 py-3 font-medium text-center">SMS</th><th className="px-4 py-3 font-medium text-center">Suivi</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.map((m) => (
                <tr key={m._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar name={`${m.firstName} ${m.lastName}`} />
                    <div><div className="font-medium">{m.firstName} {m.lastName} {m.isNewcomer && <Badge tone="gold">Nouveau</Badge>}</div><div className="text-xs text-slate-500 md:hidden">{m.phone}</div></div></div></td>
                  <td className="px-4 py-3 hidden md:table-cell">{m.phone}</td>
                  <td className="px-4 py-3 hidden lg:table-cell">{LANGS[m.locale]}</td>
                  <td className="px-4 py-3 text-center"><Switch checked={has(m, 'SMS')} onChange={(v) => consent(m._id, 'SMS', v)} label={`Consentement SMS de ${m.firstName}`} /></td>
                  <td className="px-4 py-3 text-center"><Switch checked={has(m, 'FOLLOW_UP')} onChange={(v) => consent(m._id, 'FOLLOW_UP', v)} label={`Consentement au suivi de ${m.firstName}`} /></td>
                  <td className="px-4 py-3 text-right"><button onClick={() => setToDelete(m)} aria-label={`Anonymiser ${m.firstName}`} className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"><Icon name="trash" className="w-4 h-4" /></button></td>
                </tr>))}
            </tbody></table></div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Nouveau membre">
        <form onSubmit={create} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Prénom"><input name="firstName" required className={inputCls} /></Field>
            <Field label="Nom"><input name="lastName" required className={inputCls} /></Field>
          </div>
          <Field label="Téléphone" hint="Format international, ex. +243…"><input name="phone" required inputMode="tel" className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Commune ou quartier (facultatif)"><input name="commune" className={inputCls} /></Field>
            <Field label="Langue préférée"><select name="locale" className={inputCls}>{Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          </div>
          <fieldset className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2 text-sm">
            <legend className="px-1 font-medium">Consentements (avec l'accord de la personne)</legend>
            <label className="flex gap-2"><input type="checkbox" name="sms" className="rounded text-brand mt-0.5" />Recevoir des SMS de la communauté</label>
            <label className="flex gap-2"><input type="checkbox" name="followup" className="rounded text-brand mt-0.5" />Recevoir une prise de nouvelles bienveillante en cas d'absence prolongée</label>
          </fieldset>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Annuler</Button><Button loading={busy}>Enregistrer</Button></div>
        </form>
      </Modal>
      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} title="Anonymiser ce membre ?" confirmLabel="Anonymiser"
        message={`Les données personnelles de ${toDelete?.firstName ?? ''} ${toDelete?.lastName ?? ''} seront effacées définitivement. Cette action est irréversible.`} onConfirm={() => anonymize(toDelete)} />
    </div>
  );
}
