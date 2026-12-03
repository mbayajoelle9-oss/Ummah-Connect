'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

const nav = [['/', 'Tableau de bord'], ['/members', 'Membres'], ['/events', 'Activités'], ['/followup', 'Suivi communautaire'], ['/social', 'Assistance sociale']];

export default function AppLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; }
  return (
    <div className="flex min-h-screen">
      <aside className="w-60 bg-night text-ivory p-4 hidden md:flex flex-col">
        <h1 className="text-gold font-bold text-xl mb-6">UMMAH CONNECT</h1>
        <nav className="space-y-1 flex-1">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} className={`block px-3 py-2 rounded text-sm hover:bg-emerald ${path === href ? 'bg-emerald' : ''}`}>{label}</Link>
          ))}
        </nav>
        <button onClick={logout} className="text-left text-sm px-3 py-2 hover:bg-emerald rounded">Se déconnecter</button>
      </aside>
      <main className="flex-1 p-4 md:p-6 overflow-x-auto">{children}</main>
    </div>
  );
}
