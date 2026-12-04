'use client';
import { FormEvent, useEffect, useRef, useState } from 'react';

const VERSES = [
  { ar: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', fr: 'Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux' },
  { ar: 'وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ', fr: 'Entraidez-vous dans l’accomplissement du bien et de la piété', ref: 'Coran 5:2' },
  { ar: 'إِنَّمَا الْمُؤْمِنُونَ إِخْوَةٌ', fr: 'Les croyants ne sont que des frères', ref: 'Coran 49:10' },
];
const VERSE_MS = 6000;
const FEATURES = ['Membres et activités', 'Suivi bienveillant', 'Assistance sociale', 'Données confidentielles'];
const arabic = { fontFamily: 'var(--font-amiri), "Noto Naskh Arabic", serif' } as const;

/* Animations : actives uniquement si l'utilisateur n'a pas demandé de réduire les mouvements. */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  @keyframes lg-float { 0%,100% { transform: translate3d(0,0,0) scale(1) } 50% { transform: translate3d(0,-28px,0) scale(1.06) } }
  @keyframes lg-spin { to { transform: rotate(360deg) } }
  @keyframes lg-glow { 0%,100% { box-shadow: 0 0 0 0 rgba(201,162,39,.35), 0 0 36px rgba(201,162,39,.25) } 50% { box-shadow: 0 0 0 16px rgba(201,162,39,0), 0 0 64px rgba(201,162,39,.45) } }
  @keyframes lg-up { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: none } }
  @keyframes lg-fade { from { opacity: 0; transform: translateY(8px) scale(.98) } to { opacity: 1; transform: none } }
  @keyframes lg-shake { 10%,90% { transform: translateX(-1px) } 20%,80% { transform: translateX(2px) } 30%,50%,70% { transform: translateX(-5px) } 40%,60% { transform: translateX(5px) } }
  @keyframes lg-fill { from { width: 0 } to { width: 100% } }
  @keyframes lg-shine { from { transform: translateX(-140%) skewX(-14deg) } to { transform: translateX(520%) skewX(-14deg) } }
  .lg-float { animation: lg-float 10s ease-in-out infinite }
  .lg-spin { animation: lg-spin 140s linear infinite }
  .lg-spin-rev { animation: lg-spin 200s linear infinite reverse }
  .lg-glow { animation: lg-glow 3.6s ease-in-out infinite }
  .lg-up { animation: lg-up .7s cubic-bezier(.2,.7,.2,1) both }
  .lg-fade { animation: lg-fade .8s cubic-bezier(.2,.7,.2,1) both }
  .lg-shake { animation: lg-shake .5s both }
  .lg-fill { animation: lg-fill ${VERSE_MS}ms linear forwards }
  .lg-btn:hover .lg-shine { opacity: 1; animation: lg-shine .9s ease }
}
.lg-shine { opacity: 0; width: 28%; }
`;

const base = 'w-5 h-5';
const Phone = ({ className = base }: { className?: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" /></svg>;
const Lock = ({ className = base }: { className?: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>;
const Eye = ({ off }: { off?: boolean }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={base} aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}</svg>;

/** Étoile à 8 branches (rub el hizb) en traits fins : décor tournant du panneau d'accueil. */
function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" fill="none" stroke="#C9A227" strokeWidth=".5" className={className} aria-hidden="true">
      <rect x="40" y="40" width="120" height="120" />
      <rect x="40" y="40" width="120" height="120" transform="rotate(45 100 100)" />
      <circle cx="100" cy="100" r="82" /><circle cx="100" cy="100" r="62" /><circle cx="100" cy="100" r="30" />
      <rect x="70" y="70" width="60" height="60" transform="rotate(22.5 100 100)" />
      <rect x="70" y="70" width="60" height="60" transform="rotate(67.5 100 100)" />
    </svg>
  );
}

const GRADIENT = 'linear-gradient(140deg,#022c22 0%,#064E3B 55%,#0b6b52 100%)';

export default function Login() {
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [show, setShow] = useState(false);
  const [verse, setVerse] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setVerse((i) => (i + 1) % VERSES.length), VERSE_MS);
    return () => clearInterval(t);
  }, []);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError(''); setProgress(8);
    // Barre de progression : avance vite puis ralentit vers 90 %, et se complète quand le serveur répond.
    timer.current = setInterval(() => setProgress((p) => p + (90 - p) * 0.07), 120);
    const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
    try {
      const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: f.get('phone'), password: f.get('password') }) });
      stop();
      if (r.ok) { setProgress(100); setTimeout(() => { window.location.href = '/'; }, 400); return; }
      setError(r.status === 429 ? 'Trop de tentatives. Réessayez dans une minute.' : 'Téléphone ou mot de passe incorrect.');
    } catch { stop(); setError('Connexion impossible. Vérifiez votre réseau.'); }
    setShake((k) => k + 1); setProgress(0); setBusy(false);
  }

  const v = VERSES[verse];
  const field = 'block w-full rounded-xl border-slate-300 bg-white py-3 pl-11 text-sm shadow-sm transition focus:border-brand focus:ring-4 focus:ring-brand/15 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:focus:border-gold dark:focus:ring-gold/15';
  const icon = 'absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-brand dark:group-focus-within:text-gold';

  return (
    <main className="min-h-screen flex flex-col lg:grid lg:grid-cols-[1.1fr_1fr]">
      <style>{CSS}</style>

      {progress > 0 && (
        <div role="progressbar" aria-label="Connexion en cours" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} className="fixed inset-x-0 top-0 z-50 h-1">
          <div className="h-full bg-gradient-to-r from-gold via-amber-300 to-gold shadow-[0_0_14px_rgba(201,162,39,.9)] transition-[width] duration-200 ease-out" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* En-tête mobile */}
      <header className="lg:hidden relative overflow-hidden text-ivory text-center px-6 pt-10 pb-12 rounded-b-[2rem]" style={{ background: GRADIENT }}>
        <div className="pattern absolute inset-0 opacity-50" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="lg-glow lg-fade relative w-20 h-20 rounded-[1.4rem] mx-auto" />
        <p className="lg-up relative mt-4 font-semibold tracking-[.2em]">UMMAH CONNECT</p>
        <p lang="ar" dir="rtl" className="lg-up relative mt-2 text-2xl text-gold" style={{ ...arabic, animationDelay: '.15s' }}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
      </header>

      {/* Panneau d'accueil (grands écrans) */}
      <section className="relative hidden lg:flex flex-col justify-between overflow-hidden text-ivory p-12 xl:p-16" style={{ background: GRADIENT }}>
        <div className="pattern absolute inset-0 opacity-60" />
        <span className="lg-float absolute -top-28 -left-24 w-[26rem] h-[26rem] rounded-full bg-gold/20 blur-3xl" />
        <span className="lg-float absolute -bottom-32 right-0 w-[30rem] h-[30rem] rounded-full bg-emerald-300/10 blur-3xl" style={{ animationDelay: '-5s' }} />
        <div className="absolute -right-48 top-1/2 -translate-y-1/2 w-[760px] max-w-none opacity-25"><Star className="lg-spin w-full" /></div>
        <div className="absolute -right-24 top-1/2 -translate-y-1/2 w-[480px] max-w-none opacity-25"><Star className="lg-spin-rev w-full" /></div>

        <div className="relative z-10 flex items-center gap-4 lg-fade">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="lg-glow w-16 h-16 rounded-[1.2rem]" />
          <div>
            <div className="font-semibold tracking-[.22em] text-lg">UMMAH CONNECT</div>
            <div lang="ar" dir="rtl" className="text-gold text-2xl leading-tight" style={arabic}>أُمَّة كونكت</div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <h1 className="lg-up text-4xl xl:text-5xl font-semibold leading-tight" style={{ animationDelay: '.1s' }}>
            Accompagner la communauté,<br /><span className="bg-gradient-to-r from-gold to-amber-200 bg-clip-text text-transparent">avec respect et discrétion.</span>
          </h1>
          <p className="lg-up mt-4 text-slate-300 max-w-md" style={{ animationDelay: '.25s' }}>Membres, activités, communication et assistance sociale : au même endroit, avec le consentement de chacun.</p>

          <div className="lg-up mt-8 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-6" style={{ animationDelay: '.4s' }}>
            <div key={verse} className="lg-fade min-h-[8.5rem]">
              <p lang="ar" dir="rtl" className="text-3xl xl:text-4xl text-gold leading-[1.8]" style={arabic}>{v.ar}</p>
              <p className="mt-2 text-sm text-slate-300">{v.fr}{v.ref && <span className="text-slate-400"> — {v.ref}</span>}</p>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <div className="h-1 flex-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                <div key={verse} className="lg-fill h-full rounded-full bg-gradient-to-r from-gold to-amber-200" />
              </div>
              <div className="flex gap-1.5" aria-hidden="true">{VERSES.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i === verse ? 'w-5 bg-gold' : 'w-1.5 bg-white/25'}`} />)}</div>
            </div>
          </div>
        </div>

        <div className="relative z-10">
          <div className="flex flex-wrap gap-2">
            {FEATURES.map((t, i) => <span key={t} className="lg-up inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200" style={{ animationDelay: `${0.55 + i * 0.1}s` }}><span className="w-1.5 h-1.5 rounded-full bg-gold" />{t}</span>)}
          </div>
          <p className="mt-5 text-xs text-slate-400">Vos données restent confidentielles et sous votre contrôle.</p>
        </div>
      </section>

      {/* Formulaire */}
      <section className="relative flex-1 flex items-center justify-center px-6 py-10 bg-ivory dark:bg-slate-950">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand/5 dark:bg-gold/5 blur-3xl" />
        <form onSubmit={submit} className="lg-up relative w-full max-w-sm space-y-5" noValidate={false}>
          <div>
            <h2 className="text-3xl font-semibold text-brand dark:text-gold">Connexion</h2>
            <p lang="ar" dir="rtl" className="text-xl text-gold dark:text-amber-300 mt-1 text-left" style={arabic}>تسجيل الدخول</p>
            <p className="text-sm text-slate-500 mt-2">Accédez à votre espace de gestion.</p>
          </div>

          <label className="block">
            <span className="block text-sm font-medium mb-1.5">Téléphone</span>
            <span className="group relative block">
              <Phone className={`${base} ${icon}`} />
              <input name="phone" required placeholder="+243 …" inputMode="tel" autoComplete="username" className={`${field} pr-4`} />
            </span>
          </label>

          <label className="block">
            <span className="block text-sm font-medium mb-1.5">Mot de passe</span>
            <span className="group relative block">
              <Lock className={`${base} ${icon}`} />
              <input name="password" type={show ? 'text' : 'password'} required minLength={8} autoComplete="current-password" className={`${field} pr-12`} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed={show}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition"><Eye off={show} /></button>
            </span>
          </label>

          {error && <p key={shake} role="alert" className="lg-shake rounded-xl bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 text-sm px-4 py-3 border border-red-100 dark:border-red-900/40">{error}</p>}

          <button disabled={busy} className="lg-btn group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-brand to-brand-soft py-3 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 disabled:opacity-70 disabled:hover:translate-y-0">
            <span className="lg-shine pointer-events-none absolute inset-y-0 left-0 bg-white/25" />
            <span className="relative inline-flex items-center justify-center gap-2">
              {busy && <span className="w-4 h-4 rounded-full border-2 border-white/80 border-t-transparent animate-spin" aria-hidden="true" />}
              {busy ? 'Connexion en cours…' : 'Se connecter'}
            </span>
          </button>

          <p className="flex items-start gap-2 text-xs text-slate-500">
            <Lock className="w-4 h-4 shrink-0 mt-px" />Mot de passe oublié ? Demandez un nouveau mot de passe provisoire à l’administrateur de votre mosquée.
          </p>
        </form>
      </section>
    </main>
  );
}
