/**
 * Session sealing.
 *
 * The GitHub access token never reaches the browser. It is AES-256-GCM sealed
 * into an httpOnly cookie, and the encryption key is derived from
 * GITHUB_CLIENT_SECRET so there is no second secret to provision on deploy.
 */

const SESSION_COOKIE = "gw_sess";
const STATE_COOKIE = "gw_oauth_state";
const PKCE_COOKIE = "gw_pkce";
const RETURN_COOKIE = "gw_return";
const INFO = "github-wrapped-session-v1";

export interface Session {
  token: string;
  login: string;
  scope: string;
  /** epoch ms, null when the OAuth app issues non-expiring tokens */
  expiresAt: number | null;
  refreshToken: string | null;
}

function enc() {
  return new TextEncoder();
}

function secret(): string {
  const s = process.env.GITHUB_CLIENT_SECRET;
  if (!s) {
    throw new Error(
      "GITHUB_CLIENT_SECRET is not set. Add it in Vercel env vars (and .env.local for dev).",
    );
  }
  return s;
}

async function key(): Promise<CryptoKey> {
  const ikm = await crypto.subtle.importKey(
    "raw",
    enc().encode(secret()),
    "HKDF",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: enc().encode(INFO),
      info: enc().encode(INFO),
    },
    ikm,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function toB64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(value: string): Uint8Array {
  const pad = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(pad + "=".repeat((4 - (pad.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function sealSession(session: Session): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(),
    enc().encode(JSON.stringify(session)),
  );
  const packed = new Uint8Array(iv.length + ct.byteLength);
  packed.set(iv, 0);
  packed.set(new Uint8Array(ct), iv.length);
  return toB64Url(packed.buffer);
}

export async function openSession(value: string): Promise<Session | null> {
  try {
    const packed = fromB64Url(value);
    const iv = packed.slice(0, 12);
    const ct = packed.slice(12);
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      await key(),
      ct,
    );
    const parsed = JSON.parse(new TextDecoder().decode(plain)) as Session;
    if (typeof parsed?.token !== "string" || typeof parsed?.login !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export const cookies = {
  SESSION_COOKIE,
  STATE_COOKIE,
  PKCE_COOKIE,
  RETURN_COOKIE,
  session(maxAgeSec: number, value: string) {
    return {
      name: SESSION_COOKIE,
      value,
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV !== "development",
      path: "/",
      maxAge: maxAgeSec,
    };
  },
  /** short-lived helper cookie for anything that must survive the GitHub round trip */
  ephemeral(name: string, value: string, maxAgeSec = 600) {
    return {
      name,
      value,
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV !== "development",
      path: "/",
      maxAge: maxAgeSec,
    };
  },
  state(value: string) {
    return this.ephemeral(STATE_COOKIE, value);
  },
  clear(name: string) {
    return { name, value: "", httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 0 };
  },
};
