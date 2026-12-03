'use client';
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Icon, IconName } from './icons';

/* ---------- Boutons ---------- */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; loading?: boolean; icon?: IconName; size?: 'sm' | 'md' };
const BTN = {
  primary: 'bg-brand text-white hover:bg-brand-soft shadow-sm',
  secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700',
  ghost: 'text-brand hover:bg-brand-tint dark:text-gold dark:hover:bg-slate-800',
  danger: 'bg-red-700 text-white hover:bg-red-800',
};
export function Button({ variant = 'primary', loading, icon, size = 'md', className = '', children, disabled, ...p }: BtnProps) {
  return (
    <button {...p} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm'} ${BTN[variant]} ${className}`}>
      {loading ? <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden /> : icon && <Icon name={icon} className="w-4 h-4" />}
      {children}
    </button>
  );
}

/* ---------- Structure ---------- */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div><h1 className="text-2xl font-semibold text-brand dark:text-gold">{title}</h1>{subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">{subtitle}</p>}</div>
      {action}
    </div>
  );
}
export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 shadow-card ${className}`}>{children}</div>
);
const TONES = { green: 'bg-brand-tint text-brand dark:bg-brand/30 dark:text-emerald-200', gold: 'bg-gold-soft text-amber-800 dark:bg-gold/20 dark:text-gold', red: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300', blue: 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300' };
export const Badge = ({ children, tone = 'slate' }: { children: ReactNode; tone?: keyof typeof TONES }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>
);
export function Avatar({ name }: { name: string }) {
  const i = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return <span className="inline-flex w-9 h-9 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand text-xs font-semibold dark:bg-brand/40 dark:text-emerald-100" aria-hidden>{i}</span>;
}
export function EmptyState({ icon, title, hint, action }: { icon: IconName; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="text-center py-14 px-4">
      <span className="inline-flex w-14 h-14 items-center justify-center rounded-full bg-brand-tint text-brand dark:bg-slate-800 dark:text-gold mb-4"><Icon name={icon} className="w-7 h-7" /></span>
      <p className="font-medium">{title}</p>{hint && <p className="text-sm text-slate-500 mt-1">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export const Skeleton = ({ rows = 4 }: { rows?: number }) => (
  <div className="p-4 space-y-3" aria-busy="true" aria-label="Chargement">{Array.from({ length: rows }).map((_, i) => <div key={i} className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
);
export const ErrorNote = ({ message }: { message: string }) => message ? <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 text-sm px-4 py-3 mb-4">{message}</p> : null;

/* ---------- Formulaires ---------- */
export const inputCls = 'block w-full rounded-lg border-slate-300 bg-white text-sm focus:border-brand focus:ring-brand dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100 dark:placeholder-slate-500';
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block"><span className="block text-sm font-medium mb-1.5">{label}</span>{children}{hint && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}</label>;
}
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-700'}`}>
      <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}

/* ---------- Modale ---------- */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector<HTMLElement>('input,select,textarea,button')?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-night/60 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[90vh] overflow-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900">
          <h2 className="font-semibold text-lg">{title}</h2>
          <button onClick={onClose} aria-label="Fermer" className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"><Icon name="x" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
export function Confirm({ open, title, message, confirmLabel, onConfirm, onClose }: { open: boolean; title: string; message: string; confirmLabel: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">{message}</p>
      <div className="flex justify-end gap-3"><Button variant="secondary" onClick={onClose}>Annuler</Button><Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></div>
    </Modal>
  );
}

/* ---------- Notifications ---------- */
type Toast = { id: number; text: string; tone: 'ok' | 'err' };
const ToastCtx = createContext<(text: string, tone?: 'ok' | 'err') => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, text, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] space-y-2" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${t.tone === 'ok' ? 'bg-brand' : 'bg-red-700'}`}>
            <Icon name={t.tone === 'ok' ? 'check' : 'x'} className="w-4 h-4" />{t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
