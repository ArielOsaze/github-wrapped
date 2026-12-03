import { NextResponse } from "next/server";
import { authorizeUrl, pkce, randomToken, redirectUri } from "@/lib/auth/github";
import { cookies as c } from "@/lib/auth/session";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = url.searchParams.get("return") ?? "/wrap";
  // same-origin relative paths only, never protocol-relative ones
  const safeReturn = back.startsWith("/") && !back.startsWith("//") ? back : "/wrap";

  let authUrl: string;
  let state: string;
  let verifier: string;
  try {
    const pair = await pkce();
    state = randomToken();
    verifier = pair.verifier;
    authUrl = authorizeUrl({
      state,
      challenge: pair.challenge,
      redirect: redirectUri(url.origin),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "oauth misconfigured" },
      { status: 500 },
    );
  }

  const res = NextResponse.redirect(authUrl, 302);
  res.cookies.set(c.state(state));
  res.cookies.set(c.ephemeral(c.PKCE_COOKIE, verifier));
  res.cookies.set(c.ephemeral(c.RETURN_COOKIE, safeReturn));
  return res;
}
