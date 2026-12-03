import { NextRequest, NextResponse } from 'next/server';
import { API, setTokens } from '@/lib/session';

// Le navigateur ne voit jamais le jeton : il appelle /api/proxy/*, qui ajoute le Bearer depuis un cookie httpOnly.
async function forward(req: NextRequest, path: string[]) {
  const url = `${API}/${path.join('/')}${req.nextUrl.search}`;
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await req.text();
  const call = (token?: string) => fetch(url, { method: req.method, body, cache: 'no-store', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });

  let access = req.cookies.get('uc_access')?.value;
  let renewed: { accessToken: string; refreshToken: string } | null = null;
  let r = await call(access);
  const refresh = req.cookies.get('uc_refresh')?.value;
  if (r.status === 401 && refresh) {
    const rr = await fetch(`${API}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: refresh }) });
    if (rr.ok) { renewed = await rr.json(); r = await call(renewed!.accessToken); }
  }
  const out = new NextResponse(r.status === 204 ? null : await r.text(), { status: r.status, headers: { 'Content-Type': 'application/json' } });
  return renewed ? setTokens(out, renewed) : out;
}
type Ctx = { params: Promise<{ path: string[] }> };
const h = async (req: NextRequest, c: Ctx) => forward(req, (await c.params).path);
export { h as GET, h as POST, h as PATCH, h as DELETE };
