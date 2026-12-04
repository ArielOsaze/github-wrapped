import { NextResponse } from "next/server";
import { cookies as c, sealSession } from "@/lib/auth/session";

/**
 * Local sign-in without an OAuth app.
 *
 * Registering an OAuth App needs the account's own browser session, so the first
 * run on a new machine cannot get past it. This route takes a token the developer
 * already has, resolves the login from it, and seals the same session the real
 * callback would have written — which means every part of the app after sign-in
 * (the proxy, the harvest, the deck) is exercised exactly as it will be in
 * production, while the OAuth exchange itself stays the only thing untested.
 *
 * The token is read from the server environment and never leaves it: what reaches
 * the browser is the same httpOnly encrypted cookie. Production refuses, so this
 * cannot become a way in.
 */

const API = "https://api.github.com";

export async function GET(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "not available" }, { status: 404 });
  }

  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return NextResponse.json(
      {
        error:
          "GITHUB_TOKEN is not set. Either set it in .env.local for local testing, or register an OAuth App and set GITHUB_CLIENT_ID.",
      },
      { status: 500 },
    );
  }

  const res = await fetch(`${API}/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "github-wrapped",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    return NextResponse.json({ error: `github rejected the token (${res.status})` }, { status: 502 });
  }
  const who = (await res.json().catch(() => ({}))) as { login?: string };
  if (!who.login) {
    return NextResponse.json({ error: "github returned no login" }, { status: 502 });
  }

  const sealed = await sealSession({
    token,
    login: who.login,
    scope: res.headers.get("x-oauth-scopes") ?? "",
    expiresAt: null,
    refreshToken: null,
  });

  const url = new URL(req.url);
  const out = NextResponse.redirect(new URL("/wrap", url.origin), 302);
  out.cookies.set(c.session(60 * 60 * 8, sealed));
  return out;
}
