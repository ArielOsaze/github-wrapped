import type { HarvestProgress } from "./types";

export class GhError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly kind: "not-connected" | "rate-limit" | "not-found" | "upstream",
  ) {
    super(message);
  }
}

export interface GhResponse<T> {
  data: T;
  status: number;
  lastPage: number | null;
  rateRemaining: number | null;
}

const LINK_PAGE = /rel="last".*?[?&]page=(\d+)/;

export class GhClient {
  requests = 0;
  rateRemaining: number | null = null;
  private queue = 0;
  private waiters: (() => void)[] = [];

  constructor(private readonly concurrency = 6) {}

  private async slot(): Promise<void> {
    if (this.queue < this.concurrency) {
      this.queue++;
      return;
    }
    await new Promise<void>((res) => this.waiters.push(res));
    this.queue++;
  }

  private release(): void {
    this.queue--;
    const next = this.waiters.shift();
    if (next) next();
  }

  async get<T>(
    path: string,
    params: Record<string, string | number | undefined> = {},
  ): Promise<GhResponse<T>> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, String(v));
    const url = `/api/gh?p=${encodeURIComponent(path)}${qs.size ? `&${qs}` : ""}`;

    await this.slot();
    let res: Response;
    try {
      res = await fetch(url, { cache: "no-store" });
    } finally {
      this.release();
    }
    this.requests++;

    const remaining = res.headers.get("x-ratelimit-remaining");
    if (remaining !== null) this.rateRemaining = Number(remaining);

    if (res.status === 401) {
      throw new GhError("github session expired", 401, "not-connected");
    }
    if (res.status === 403 || res.status === 429) {
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      const secondary = /secondary rate limit|abuse/i.test(body.message ?? "");
      throw new GhError(
        secondary ? "github is throttling this app" : "github rate limit reached",
        res.status,
        "rate-limit",
      );
    }

    const link = res.headers.get("link");
    const match = link ? LINK_PAGE.exec(link) : null;

    if (res.status === 204) {
      return { data: null as T, status: res.status, lastPage: null, rateRemaining: this.rateRemaining };
    }
    const data = (await res.json().catch(() => null)) as T | null;
    if (res.status >= 400 && res.status !== 202) {
      throw new GhError(
        (data as { message?: string } | null)?.message ?? `upstream ${res.status}`,
        res.status,
        res.status === 404 ? "not-found" : "upstream",
      );
    }
    return {
      data: (data ?? null) as T,
      status: res.status,
      lastPage: match ? Number(match[1]) : null,
      rateRemaining: this.rateRemaining,
    };
  }
}

/**
 * A handle as a person actually types it. "@arielosaze", "ArielOsaze",
 * "https://github.com/ArielOsaze" and "github.com/arielosaze?tab=repositories"
 * are the same account, and the profile link is what people copy from GitHub.
 * GitHub caps a login at 39 characters and allows an alnum edge only.
 */
export function parseHandle(input: string): string | null {
  let s = input.trim();
  if (!s) return null;
  if (/^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(s)) {
    const href = /^github\.com\//i.test(s) ? `https://${s}` : s;
    try {
      s = new URL(href).pathname.split("/").filter(Boolean)[0] ?? "";
    } catch {
      return null;
    }
  }
  s = s.replace(/^@/, "").replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38}[A-Za-z0-9])?$/.test(s) ? s : null;
}

export function progress(
  patch: Partial<HarvestProgress> & { phase: HarvestProgress["phase"] },
): HarvestProgress {
  return { done: 0, total: 0, current: null, requestsUsed: 0, ...patch };
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
