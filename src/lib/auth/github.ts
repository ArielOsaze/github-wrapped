import type { Session } from "./session";

const GH = "https://github.com";
const API = "https://api.github.com";

export function clientId(): string {
  const id = process.env.GITHUB_CLIENT_ID;
  if (!id) {
    throw new Error(
      "GITHUB_CLIENT_ID is not set. Register an OAuth App at github.com/settings/developers.",
    );
  }
  return id;
}

/** read:user only: it names the account so commits can be filtered by author.
   No repository scope exists here, so private data is unreachable by design. */
export function scopes(): string {
  return process.env.GITHUB_OAUTH_SCOPE ?? "read:user";
}

export function redirectUri(origin: string): string {
  const base = process.env.AUTH_REDIRECT_BASE?.replace(/\/$/, "");
  return `${base ?? origin}/api/auth/github/callback`;
}

function b64url(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let bin = "";
  for (const b of view) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomToken(bytes = 32): string {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)).buffer);
}

export async function pkce(): Promise<{ verifier: string; challenge: string }> {
  const verifier = randomToken(48);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return { verifier, challenge: b64url(digest) };
}

export function authorizeUrl(opts: {
  state: string;
  challenge: string;
  redirect: string;
}): string {
  const u = new URL(`${GH}/login/oauth/authorize`);
  u.searchParams.set("client_id", clientId());
  u.searchParams.set("redirect_uri", opts.redirect);
  u.searchParams.set("state", opts.state);
  u.searchParams.set("code_challenge", opts.challenge);
  u.searchParams.set("code_challenge_method", "S256");
  u.searchParams.set("allow_signup", "true");
  const scope = scopes();
  if (scope) u.searchParams.set("scope", scope);
  return u.toString();
}

interface RawTokenResponse {
  access_token?: string;
  scope?: string;
  token_type?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  error?: string;
  error_description?: string;
}

async function postToken(body: Record<string, string>): Promise<RawTokenResponse> {
  const res = await fetch(`${GH}/login/oauth/access_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ client_id: clientId(), client_secret: process.env.GITHUB_CLIENT_SECRET, ...body }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as RawTokenResponse;
  if (!res.ok || json.error || !json.access_token) {
    throw new Error(json.error_description ?? json.error ?? "token exchange failed");
  }
  return json;
}

function toSession(json: RawTokenResponse, login: string): Session {
  return {
    token: json.access_token!,
    login,
    scope: json.scope ?? "",
    expiresAt: json.expires_in ? Date.now() + json.expires_in * 1000 : null,
    refreshToken: json.refresh_token ?? null,
  };
}

export async function exchangeCode(opts: {
  code: string;
  verifier: string;
  redirect: string;
}): Promise<Session> {
  const json = await postToken({
    code: opts.code,
    code_verifier: opts.verifier,
    redirect_uri: opts.redirect,
    grant_type: "authorization_code",
  });
  // The identity can change between authorize and callback, so always revalidate.
  const who = await fetch(`${API}/user`, {
    headers: { Authorization: `Bearer ${json.access_token}`, Accept: "application/vnd.github+json" },
    cache: "no-store",
  });
  if (!who.ok) throw new Error("could not read the authorized GitHub account");
  const me = (await who.json()) as { login?: string };
  if (!me.login) throw new Error("GitHub returned no login");
  return toSession(json, me.login);
}

export async function refreshSession(session: Session): Promise<Session | null> {
  if (!session.refreshToken) return null;
  try {
    const json = await postToken({
      grant_type: "refresh_token",
      refresh_token: session.refreshToken,
    });
    return toSession(json, session.login);
  } catch {
    return null;
  }
}

/** true when the token is within 5 minutes of expiring */
export function isStale(session: Session): boolean {
  return session.expiresAt !== null && session.expiresAt - Date.now() < 5 * 60 * 1000;
}
