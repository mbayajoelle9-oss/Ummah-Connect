import { NextRequest, NextResponse } from 'next/server';
import { API, setTokens } from '@/lib/session';

export async function POST(req: NextRequest) {
  const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await req.text() });
  if (!r.ok) return NextResponse.json({ error: 'Identifiants invalides' }, { status: 401 });
  return setTokens(NextResponse.json({ ok: true }), await r.json());
}
