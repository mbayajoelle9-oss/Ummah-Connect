'use client';
import { useCallback, useEffect, useState } from 'react';

export async function api<T = any>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api/proxy/${path}`, { ...init, headers: { 'Content-Type': 'application/json' } });
  if (r.status === 401) { window.location.href = '/login'; throw new Error('401'); }
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.error ?? `Erreur ${r.status}`);
  return data as T;
}
export const post = (p: string, b: unknown) => api(p, { method: 'POST', body: JSON.stringify(b) });
export const patch = (p: string, b: unknown) => api(p, { method: 'PATCH', body: JSON.stringify(b) });

export function useList<T = any>(path: string) {
  const [data, setData] = useState<T[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try { setData(await api<T[]>(path)); setError(''); } catch (e: any) { setError(e.message); }
    setLoading(false);
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, loading, reload };
}
