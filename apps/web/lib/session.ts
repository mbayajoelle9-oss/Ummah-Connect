import { NextResponse } from 'next/server';

export const API = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';
const base = { httpOnly: true, sameSite: 'strict' as const, secure: process.env.NODE_ENV === 'production', path: '/' };

export function setTokens(res: NextResponse, t: { accessToken: string; refreshToken: string }) {
  res.cookies.set('uc_access', t.accessToken, { ...base, maxAge: 15 * 60 });
  res.cookies.set('uc_refresh', t.refreshToken, { ...base, maxAge: 30 * 864e3 });
  return res;
}
