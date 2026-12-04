'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Icon, IconName } from '@/lib/icons';
import { post, useMe } from '@/lib/client';
import { Button, Field, Modal, ToastProvider, inputCls, useToast } from '@/lib/ui';

const ROLE: Record<string, string> = { SUPER_ADMIN: 'Administrateur', IMAM: 'Imam', AGENT: 'Agent', SOCIAL: 'Assistance sociale' };
// [chemin, libellé, icône, rôles autorisés (absent = tous)]
const NAV: [string, string, IconName, string[]?][] = [
  ['/', 'Tableau de bord', 'chart'],
  ['/mosques', 'Mosquées', 'pin', ['SUPER_ADMIN', 'IMAM']],
  ['/users', 'Utilisateurs', 'userplus', ['SUPER_ADMIN', 'IMAM']],
  ['/members', 'Membres', 'users'],
  ['/events', 'Activités', 'calendar'],
  ['/followup', 'Suivi communautaire', 'heart'],
  ['/social', 'Assistance sociale', 'lifebuoy'],
];

function Nav({ path, role, onNavigate }: { path: string; role?: string; onNavigate?: () => void }) {
  return (
    <nav className="space-y-1" aria-label="Navigation principale">
      {NAV.filter(([, , , roles]) => !roles || (role && roles.includes(role))).map(([href, label, icon]) => {
        const active = href === '/' ? path === '/' : path.startsWith(href);
        return (
          <Link key={href} href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${active ? 'bg-gold/15 text-gold font-medium' : 'text-slate-300 hover:bg-white/5'}`}>
            <Icon name={icon} />{label}
          </Link>
        );
      })}
    </nav>
  );
}

function ChangePassword({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    if (f.get('next') !== f.get('confirm')) return toast('Les deux nouveaux mots de passe sont différents.', 'err');
    setBusy(true);
    try {
      await post('users/me/password', { currentPassword: f.get('current'), newPassword: f.get('next') });
      toast('Mot de passe modifié.'); onClose();
    } catch (err: any) { toast(err.message === 'Validation' ? 'Le nouveau mot de passe doit faire 12 caractères minimum.' : err.message, 'err'); }
    setBusy(false);
  }
  return (
    <Modal open={open} onClose={onClose} title="Changer mon mot de passe">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Mot de passe actuel"><input name="current" type="password" required autoComplete="current-password" className={inputCls} /></Field>
        <Field label="Nouveau mot de passe" hint="12 caractères minimum."><input name="next" type="password" required minLength={12} autoComplete="new-password" className={inputCls} /></Field>
        <Field label="Confirmer le nouveau mot de passe"><input name="confirm" type="password" required minLength={12} autoComplete="new-password" className={inputCls} /></Field>
        <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="secondary" onClick={onClose}>Annuler</Button><Button loading={busy}>Enregistrer</Button></div>
      </form>
    </Modal>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const me = useMe();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [pwd, setPwd] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);
  useEffect(() => setOpen(false), [path]);
  function toggle() {
    const next = !dark; setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
  }
  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; }

  const Brand = (
    <div className="flex items-center gap-3 mb-8 px-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" className="w-10 h-10 rounded-xl" />
      <span className="font-semibold tracking-wide text-ivory">UMMAH CONNECT</span>
    </div>
  );
  const Foot = (
    <div className="space-y-1 border-t border-white/10 pt-4">
      {me && (
        <div className="px-3 pb-2 text-xs text-slate-400">
          <div className="text-slate-200 font-medium">{ROLE[me.role] ?? me.role}</div>
          <div className="truncate">{me.mosque?.name ?? me.phone}</div>
        </div>
      )}
      <button onClick={() => { setOpen(false); setPwd(true); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/5"><Icon name="key" />Changer mon mot de passe</button>
      <button onClick={toggle} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/5"><Icon name={dark ? 'sun' : 'moon'} />{dark ? 'Mode clair' : 'Mode sombre'}</button>
      <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/5"><Icon name="logout" />Se déconnecter</button>
    </div>
  );
  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col bg-night pattern p-4 sticky top-0 h-screen">{Brand}<div className="flex-1 overflow-y-auto"><Nav path={path} role={me?.role} /></div>{Foot}</aside>
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between bg-night text-ivory px-4 py-3">
        <span className="flex items-center gap-2 font-semibold tracking-wide text-gold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="w-8 h-8 rounded-lg" />UMMAH CONNECT
        </span>
        <button onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="p-1"><Icon name="menu" /></button>
      </header>
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="w-72 max-w-[85%] bg-night pattern p-4 flex flex-col">{Brand}<div className="flex-1 overflow-y-auto"><Nav path={path} role={me?.role} onNavigate={() => setOpen(false)} /></div>{Foot}</div>
          <button className="flex-1 bg-night/60" aria-label="Fermer le menu" onClick={() => setOpen(false)} />
        </div>
      )}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 max-w-7xl">{children}</main>
      <ChangePassword open={pwd} onClose={() => setPwd(false)} />
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return <ToastProvider><Shell>{children}</Shell></ToastProvider>;
}
