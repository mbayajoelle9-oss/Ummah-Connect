'use client';
import { FormEvent, useState } from 'react';
import { Button, Field, inputCls } from '@/lib/ui';
import { Icon } from '@/lib/icons';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('');
    const f = new FormData(e.currentTarget);
    try {
      const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: f.get('phone'), password: f.get('password') }) });
      if (r.ok) { window.location.href = '/'; return; }
      setError(r.status === 429 ? 'Trop de tentatives. Réessayez dans une minute.' : 'Téléphone ou mot de passe incorrect.');
    } catch { setError('Connexion impossible. Vérifiez votre réseau.'); }
    setBusy(false);
  }
  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      <section className="hidden lg:flex flex-col justify-between bg-night pattern text-ivory p-12">
        <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl bg-gold/20 text-gold flex items-center justify-center"><Icon name="shield" /></span><span className="font-semibold tracking-wide">UMMAH CONNECT</span></div>
        <div>
          <h1 className="text-4xl font-semibold leading-tight">Accompagner la communauté,<br /><span className="text-gold">avec respect et discrétion.</span></h1>
          <p className="mt-4 text-slate-300 max-w-md">Membres, activités, communication et assistance sociale : au même endroit, avec le consentement de chacun.</p>
        </div>
        <p className="text-xs text-slate-400">Vos données restent confidentielles et sous votre contrôle.</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div className="lg:hidden text-center"><span className="inline-flex w-12 h-12 rounded-xl bg-brand text-gold items-center justify-center mb-2"><Icon name="shield" /></span><div className="font-semibold text-brand dark:text-gold">UMMAH CONNECT</div></div>
          <div><h2 className="text-2xl font-semibold">Connexion</h2><p className="text-sm text-slate-500 mt-1">Accédez à votre espace de gestion.</p></div>
          <Field label="Téléphone"><input name="phone" required placeholder="+243 …" inputMode="tel" autoComplete="username" className={inputCls} /></Field>
          <Field label="Mot de passe"><input name="password" type="password" required minLength={8} autoComplete="current-password" className={inputCls} /></Field>
          {error && <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 text-sm px-3 py-2">{error}</p>}
          <Button loading={busy} className="w-full">Se connecter</Button>
        </form>
      </section>
    </main>
  );
}
