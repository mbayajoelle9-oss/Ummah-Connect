'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { Icon, IconName } from '@/lib/icons';
import { ToastProvider } from '@/lib/ui';

const NAV: [string, string, IconName][] = [['/', 'Tableau de bord', 'chart'], ['/members', 'Membres', 'users'], ['/events', 'Activités', 'calendar'], ['/followup', 'Suivi communautaire', 'heart'], ['/social', 'Assistance sociale', 'lifebuoy']];

function Nav({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  return (
    <nav className="space-y-1" aria-label="Navigation principale">
      {NAV.map(([href, label, icon]) => {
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

export default function AppLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);
  useEffect(() => setOpen(false), [path]);
  function toggle() {
    const next = !dark; setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
  }
  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; }
  const Brand = <div className="flex items-center gap-3 mb-8 px-2"><span className="w-9 h-9 rounded-xl bg-gold/20 text-gold flex items-center justify-center"><Icon name="shield" className="w-5 h-5" /></span><span className="font-semibold tracking-wide text-ivory">UMMAH CONNECT</span></div>;
  const Foot = (
    <div className="space-y-1 border-t border-white/10 pt-4">
      <button onClick={toggle} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/5"><Icon name={dark ? 'sun' : 'moon'} />{dark ? 'Mode clair' : 'Mode sombre'}</button>
      <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/5"><Icon name="logout" />Se déconnecter</button>
    </div>
  );
  return (
    <ToastProvider>
      <div className="min-h-screen lg:flex">
        <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col bg-night pattern p-4 sticky top-0 h-screen">{Brand}<div className="flex-1">{<Nav path={path} />}</div>{Foot}</aside>
        <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between bg-night text-ivory px-4 py-3">
          <span className="font-semibold tracking-wide text-gold">UMMAH CONNECT</span>
          <button onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="p-1"><Icon name="menu" /></button>
        </header>
        {open && (
          <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="w-72 max-w-[85%] bg-night pattern p-4 flex flex-col">{Brand}<div className="flex-1"><Nav path={path} onNavigate={() => setOpen(false)} /></div>{Foot}</div>
            <button className="flex-1 bg-night/60" aria-label="Fermer le menu" onClick={() => setOpen(false)} />
          </div>
        )}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 max-w-7xl">{children}</main>
      </div>
    </ToastProvider>
  );
}
