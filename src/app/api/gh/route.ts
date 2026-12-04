import { NextResponse } from "next/server";
import { cookies as nextCookies } from "next/headers";
import { isStale, refreshSession } from "@/lib/auth/github";
import { cookies as c, sealSession } from "@/lib/auth/session";
import { readSession } from "@/lib/auth/server";

const API = "https://api.github.com";

/**
 * Hard allowlist. The proxy only ever reaches api.github.com, only with GET,
 * and only at these shapes, so a leaked route cannot become an open proxy.
 */
const ALLOW: RegExp[] = [
  /^\/user$/,
  /^\/users\/[^/]+$/,
  /^\/user\/repos$/,
  /^\/users\/[^/]+\/repos$/,
  /^\/repos\/[^/]+\/[^/]+$/,
  /^\/repos\/[^/]+\/[^/]+\/commits$/,
  /^\/repos\/[^/]+\/[^/]+\/languages$/,
  /^\/repos\/[^/]+\/[^/]+\/contributors$/,
  /^\/repos\/[^/]+\/[^/]+\/releases$/,
  /^\/repos\/[^/]+\/[^/]+\/stats\/contributors$/,
  /^\/users\/[^/]+\/starred$/,
  /^\/users\/[^/]+\/received_events\/public$/,
  /^\/users\/[^/]+\/events\/public$/,
  /^\/search\/issues$/,
  /^\/search\/repositories$/,
  /^\/search\/commits$/,
  /^\/rate_limit$/,
];

/** endpoints that only mean something as the signed-in account */
const SELF = [/^\/user$/, /^\/user\/repos$/];

const OWNER = /^[a-z0-9][a-z0-9-]{0,38}$/i;
const FORWARDED = [
  "link",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "x-ratelimit-used",
  "retry-after",
];

export async function GET(req: Request) {
  const url = new URL(req.url);
  const path = url.searchParams.get("p");
  if (!path) return NextResponse.json({ error: "missing p" }, { status: 400 });
  if (!path.startsWith("/") || path.includes("//") || path.includes("://")) {
    return NextResponse.json({ error: "bad path" }, { status: 400 });
  }
  if (!ALLOW.some((re) => re.test(path))) {
    return NextResponse.json({ error: "path not allowed" }, { status: 403 });
  }
  // reject traversal in the owner/repo slots
  const seg = path.split("/").filter(Boolean);
  if ((seg[0] === "repos" || seg[0] === "users") && seg[1] && !OWNER.test(seg[1])) {
    return NextResponse.json({ error: "bad owner" }, { status: 400 });
  }

  /* The deck reads a public profile, so a visitor brings no credential of their
     own. Whatever the deployment has is used to lift the ceiling: the sealed
     session when somebody signed in, GITHUB_TOKEN when the operator set one, and
     an anonymous call otherwise. Anonymous is 60 requests an hour shared by every
     visitor on the box, which is why the harvest stops while it still has room. */
  let session = await readSession();
  const store = await nextCookies();
  if (session && isStale(session) && session.refreshToken) {
    const fresh = await refreshSession(session);
    if (fresh) {
      session = fresh;
      const life = Math.max(60, Math.floor(((fresh.expiresAt ?? Date.now() + 3_600_000) - Date.now()) / 1000));
      store.set(c.session(life, await sealSession(fresh)));
    }
  }

  const token = session?.token ?? process.env.GITHUB_TOKEN ?? null;
  if (!token && SELF.some((re) => re.test(path))) {
    return NextResponse.json(
      { error: "that endpoint only answers for a signed-in account", status: 401 },
      { status: 401 },
    );
  }

  const upstream = new URL(API + path);
  for (const [k, v] of url.searchParams) if (k !== "p") upstream.searchParams.set(k, v);

  const res = await fetch(upstream, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept:
        path.endsWith("/starred") || path.endsWith("/events/public")
          ? "application/vnd.github.star+json"
          : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "github-wrapped",
    },
    cache: "no-store",
  });

  const body = await res.arrayBuffer();
  const out = new NextResponse(body, { status: res.status });
  out.headers.set("content-type", res.headers.get("content-type") ?? "application/json");
  out.headers.set("cache-control", "no-store");
  for (const h of FORWARDED) {
    const v = res.headers.get(h);
    if (v) out.headers.set(h, v);
  }
  return out;
}
