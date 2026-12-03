import { NextResponse } from "next/server";
import { cookies as nextCookies } from "next/headers";
import { exchangeCode, redirectUri } from "@/lib/auth/github";
import { cookies as c, sealSession } from "@/lib/auth/session";

function fail(req: Request, reason: string) {
  const url = new URL(req.url);
  url.pathname = "/";
  url.search = "";
  url.searchParams.set("auth", "failed");
  url.searchParams.set("reason", reason);
  const res = NextResponse.redirect(url.toString(), 302);
  res.cookies.set(c.clear(c.STATE_COOKIE));
  res.cookies.set(c.clear(c.PKCE_COOKIE));
  res.cookies.set(c.clear(c.RETURN_COOKIE));
  return res;
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;

  if (params.get("error")) {
    return fail(req, params.get("error") === "access_denied" ? "cancelled" : "github_error");
  }

  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state) return fail(req, "missing_params");

  const store = await nextCookies();
  const expectedState = store.get(c.STATE_COOKIE)?.value;
  const verifier = store.get(c.PKCE_COOKIE)?.value;
  const target = store.get(c.RETURN_COOKIE)?.value ?? "/wrap";

  if (!expectedState || !verifier) return fail(req, "no_flow");
  if (expectedState !== state) return fail(req, "state_mismatch");

  let session;
  try {
    session = await exchangeCode({
      code,
      verifier,
      redirect: redirectUri(new URL(req.url).origin),
    });
  } catch {
    return fail(req, "exchange_failed");
  }

  const sealed = await sealSession(session);
  const maxAge = session.expiresAt
    ? Math.max(60, Math.floor((session.expiresAt - Date.now()) / 1000) - 60)
    : 60 * 60 * 24 * 30;

  const res = NextResponse.redirect(new URL(target, new URL(req.url).origin), 302);
  res.cookies.set(c.session(maxAge, sealed));
  res.cookies.set(c.clear(c.STATE_COOKIE));
  res.cookies.set(c.clear(c.PKCE_COOKIE));
  res.cookies.set(c.clear(c.RETURN_COOKIE));
  return res;
}
