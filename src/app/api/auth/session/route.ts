import { NextResponse } from "next/server";
import { cookies as nextCookies } from "next/headers";
import { isStale, refreshSession } from "@/lib/auth/github";
import { cookies as c, sealSession } from "@/lib/auth/session";
import { readSession } from "@/lib/auth/server";

export async function GET() {
  const session = await readSession();
  const store = await nextCookies();

  if (!session) {
    return NextResponse.json({ connected: false }, { status: 401 });
  }

  if (isStale(session) && session.refreshToken) {
    const fresh = await refreshSession(session);
    if (fresh) {
      const life = Math.max(60, Math.floor(((fresh.expiresAt ?? Date.now() + 3_600_000) - Date.now()) / 1000));
      store.set(c.session(life, await sealSession(fresh)));
      return NextResponse.json({
        connected: true,
        login: fresh.login,
        scope: fresh.scope,
        expiresAt: fresh.expiresAt,
        refreshed: true,
      });
    }
    const res = NextResponse.json({ connected: false, reason: "expired" }, { status: 401 });
    res.cookies.set(c.clear(c.SESSION_COOKIE));
    return res;
  }

  return NextResponse.json({
    connected: true,
    login: session.login,
    scope: session.scope,
    expiresAt: session.expiresAt,
  });
}

export async function DELETE() {
  await nextCookies();
  const res = NextResponse.json({ connected: false });
  res.cookies.set(c.clear(c.SESSION_COOKIE));
  return res;
}
