'use client';
import { FormEvent, useState } from 'react';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('');
    const f = new FormData(e.currentTarget);
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: f.get('phone'), password: f.get('password') }) });
    if (r.ok) window.location.href = '/'; else { setError('Téléphone ou mot de passe incorrect.'); setBusy(false); }
  }
  return (
    <main className="min-h-screen flex items-center justify-center bg-night p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-ivory rounded-2xl p-8 shadow-xl border-t-4 border-gold">
        <h1 className="text-2xl font-bold text-emerald mb-1">UMMAH CONNECT</h1>
        <p className="text-sm text-slate-500 mb-6">Connexion à l'espace de gestion</p>
        <label className="block text-sm mb-1" htmlFor="phone">Téléphone</label>
        <input id="phone" name="phone" required placeholder="+243…" className="w-full border rounded px-3 py-2 mb-4" autoComplete="username" />
        <label className="block text-sm mb-1" htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" required minLength={8} className="w-full border rounded px-3 py-2 mb-4" autoComplete="current-password" />
        {error && <p role="alert" className="text-sm text-red-700 mb-3">{error}</p>}
        <button disabled={busy} className="w-full bg-emerald text-ivory rounded py-2 font-medium disabled:opacity-60">{busy ? 'Connexion…' : 'Se connecter'}</button>
      </form>
    </main>
  );
}
