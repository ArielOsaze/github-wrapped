import { GhClient, GhError, parseHandle, sleep, type GhResponse } from "./api";
import { rollupActivity } from "./activity";
import type {
  Collaborator,
  HarvestProgress,
  Identity,
  LanguageSlice,
  RepoHit,
  WrappedStats,
} from "./types";

/* ------------------------------------------------------------------ *
 * raw shapes we actually read off the API
 * ------------------------------------------------------------------ */

interface RawUser {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  followers: number;
  public_repos: number;
  created_at: string;
}

interface RawRepo {
  full_name: string;
  name: string;
  owner: { login: string };
  description: string | null;
  html_url: string;
  language: string | null;
  fork: boolean;
  created_at: string;
  pushed_at: string | null;
  stargazers_count: number;
}

interface RawCommit {
  sha: string;
  commit?: { committer?: { date?: string }; author?: { date?: string } };
}

interface RawEvent {
  type: string;
  created_at: string;
  repo?: { name: string };
  /** the shapes that name another person, which is how the coworker beat exists */
  payload?: {
    pull_request?: { user?: { login?: string } };
    issue?: { user?: { login?: string } };
    comment?: { user?: { login?: string } };
  };
}

interface RawContributorWeek {
  w: number;
  c: number;
  a: number;
  d: number;
}

interface RawContributor {
  author?: { login?: string };
  weeks?: RawContributorWeek[];
}

interface RawStar {
  starred_at?: string;
  node?: { stargazers_count?: number; full_name?: string };
  repo?: { stargazers_count?: number; full_name?: string };
}

/* ------------------------------------------------------------------ *
 * date helpers
 * ------------------------------------------------------------------ */

export function yearBounds(year: number) {
  return {
    start: `${year}-01-01T00:00:00Z`,
    end: `${year}-12-31T23:59:59Z`,
    prevStart: `${year - 1}-01-01T00:00:00Z`,
    prevEnd: `${year - 1}-12-31T23:59:59Z`,
  };
}

/** calendar date in the viewer's own timezone, not UTC */
function inYear(iso: string | null, year: number): boolean {
  if (!iso) return false;
  return new Date(iso).getFullYear() === year;
}

/* ------------------------------------------------------------------ *
 * config
 * ------------------------------------------------------------------ */

export interface HarvestOptions {
  client: GhClient;
  year: number;
  onProgress?: (p: HarvestProgress) => void;
  /** hard ceiling on upstream calls so one run can never burn an hour of quota */
  budget?: number;
  /** extra repos contributed to but not owned, discovered through the event feed */
  maxCandidates?: number;
  /**
   * Whose year to read. Left out, the harvest asks GitHub who the token belongs
   * to. Given, everything is read off that account's public page: no token, no
   * scopes, nothing private reachable — which is what a username-only product is.
   */
  login?: string;
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  Go: "#00add8",
  Rust: "#dea584",
  "C++": "#f34b7d",
  C: "#555bab",
  "C#": "#178600",
  Java: "#b07219",
  PHP: "#4f5d95",
  Ruby: "#701516",
  Swift: "#f05138",
  Kotlin: "#a97bff",
  Dart: "#00b4ab",
  HTML: "#e34c26",
  CSS: "#563d7c",
  SCSS: "#c6538c",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  Shell: "#89e051",
  Lua: "#000080",
  Zig: "#ec915c",
  Elixir: "#6e4a7e",
  Haskell: "#5e5086",
  "Jupyter Notebook": "#da5b0b",
  "Objective-C": "#438eff",
  Dockerfile: "#384d54",
  Makefile: "#427819",
  Solidity: "#aa6746",
  Astro: "#d44f00",
};

export function languageColor(name: string | null | undefined): string {
  if (!name) return "#8b8b9a";
  return LANG_COLORS[name] ?? "#8b8b9a";
}

/* ------------------------------------------------------------------ *
 * the harvest
 * ------------------------------------------------------------------ */

export async function harvest(opts: HarvestOptions): Promise<WrappedStats> {
  const { client, year, onProgress } = opts;
  const budget = opts.budget ?? 900;
  const maxCandidates = opts.maxCandidates ?? 140;
  const b = yearBounds(year);
  const emit = (p: HarvestProgress) => onProgress?.({ ...p, requestsUsed: client.requests });

  let skipped = 0;
  /* Stop with room left on the meter. A public read is 60 calls an hour for the
     whole server, so a harvest that walks into the 403 loses the rest of the year
     and the run ends in an error screen; a harvest that stops at three leaves a
     shorter deck and the coverage line that explains it. */
  const within = () =>
    client.requests < budget && (client.rateRemaining === null || client.rateRemaining > 3);

  /* 1. identity ---------------------------------------------------- */
  emit({ phase: "identity", done: 0, total: 6, current: null, requestsUsed: 0 });
  const asked = opts.login ? parseHandle(opts.login) : null;
  if (opts.login && !asked) {
    throw new GhError(`"${opts.login}" is not a GitHub username`, 422, "not-found");
  }
  // a named account is read off its public page; otherwise GitHub answers for the token
  const me = asked
    ? await client.get<RawUser>(`/users/${asked}`)
    : await client.get<RawUser>("/user");
  const login = me.data.login;
  const identity: Identity = {
    login: me.data.login,
    name: me.data.name ?? null,
    avatarUrl: me.data.avatar_url,
    htmlUrl: me.data.html_url,
    followers: me.data.followers,
    publicRepos: me.data.public_repos,
    createdAt: me.data.created_at ?? null,
  };

  /* 2. repo inventory --------------------------------------------- */
  emit({ phase: "repos", done: 1, total: 6, current: null, requestsUsed: client.requests });
  const seen = new Map<string, RawRepo>();
  for (let page = 1; page <= 5; page++) {
    if (!within()) break;
    const res = await client.get<RawRepo[]>(
      asked ? `/users/${login}/repos` : "/user/repos",
      {
        // the affiliation dial only exists on the authenticated listing, and it is
        // the difference between public work and everything a token can reach
        ...(asked ? {} : { affiliation: "owner,collaborator,organization_member" }),
        sort: "pushed",
        direction: "desc",
        per_page: 100,
        page,
      },
    );
    const rows = res.data ?? [];
    for (const r of rows) seen.set(r.full_name.toLowerCase(), r);
    if (rows.length < 100) break;
    // sorted by pushed desc, so once we fall out of the year we are done
    const oldest = rows.at(-1)?.pushed_at;
    if (oldest && new Date(oldest) < new Date(b.start)) break;
  }

  /* 3. event feed: find repos we push to but do not appear in /user/repos */
  emit({ phase: "repos", done: 2, total: 6, current: null, requestsUsed: client.requests });
  const extraRepos = new Set<string>();
  /** who else was in the room: the event feed is the only public record of that */
  const peers = new Map<string, Collaborator>();
  const eventBuckets: { pushes: number; prs: number; reviews: number; issues: number; created: number } = {
    pushes: 0,
    prs: 0,
    reviews: 0,
    issues: 0,
    created: 0,
  };
  const self = login.toLowerCase();
  const notePeer = (name: string | undefined, via: Collaborator["via"]) => {
    if (!name) return;
    const key = name.toLowerCase();
    if (key === self) return;
    const seen = peers.get(key);
    if (seen) seen.hits++;
    else peers.set(key, { login: name, hits: 1, via });
  };
  try {
    for (let page = 1; page <= 3 && within(); page++) {
      const res = await client.get<RawEvent[]>(`/users/${login}/events/public`, {
        per_page: 100,
        page,
      });
      const rows = res.data ?? [];
      for (const ev of rows) {
        if (!inYear(ev.created_at, year)) continue;
        const full = ev.repo?.name?.toLowerCase();
        if (!full) continue;
        if (ev.type === "PushEvent") {
          eventBuckets.pushes++;
          if (!seen.has(full)) extraRepos.add(full);
          // pushing into someone else's repository is the plainest coworker there is
          notePeer(full.split("/")[0], "repo");
        } else if (ev.type === "PullRequestEvent") {
          eventBuckets.prs++;
          notePeer(ev.payload?.pull_request?.user?.login, "pr");
        } else if (ev.type === "PullRequestReviewEvent") {
          eventBuckets.reviews++;
          notePeer(ev.payload?.pull_request?.user?.login, "review");
        } else if (ev.type === "IssuesEvent") {
          eventBuckets.issues++;
          notePeer(ev.payload?.issue?.user?.login, "issue");
        } else if (ev.type === "IssueCommentEvent") {
          notePeer(ev.payload?.comment?.user?.login, "issue");
        } else if (ev.type === "PullRequestReviewCommentEvent") {
          notePeer(ev.payload?.comment?.user?.login, "review");
        } else if (ev.type === "CreateEvent") eventBuckets.created++;
      }
      if (rows.length < 100) break;
      const oldest = rows.at(-1)?.created_at;
      // the events API only retains ~90 days, so this is a recent window
      if (oldest && new Date(oldest) < new Date(b.start)) break;
    }
  } catch {
    /* the event feed is enrichment only */
  }

  for (const full of extraRepos) {
    if (!within()) break;
    try {
      const res = await client.get<RawRepo>(`/repos/${full}`);
      if (res.data?.full_name) seen.set(res.data.full_name.toLowerCase(), res.data);
    } catch {
      /* archived, moved or 404 */
    }
  }

  /* 4. per-repo commit counts, 1 call each ------------------------- */
  const candidates = [...seen.values()]
    .filter((r) => r.pushed_at && new Date(r.pushed_at) >= new Date(b.start))
    .sort((x, y) => (y.pushed_at ?? "").localeCompare(x.pushed_at ?? ""))
    .slice(0, maxCandidates);

  emit({ phase: "commits", done: 3, total: 6, current: null, requestsUsed: client.requests });

  const hits: RepoHit[] = [];
  const stamps = new Map<string, string[]>();

  const scan = async (repo: RawRepo): Promise<RepoHit> => {
    const key = repo.full_name.toLowerCase();
    const base: RepoHit = {
      full: repo.full_name,
      name: repo.name,
      owner: repo.owner?.login ?? repo.full_name.split("/")[0],
      description: repo.description,
      url: repo.html_url,
      language: repo.language,
      commits: 0,
      sampledCommits: 0,
      additions: null,
      deletions: null,
      firstPushAt: null,
      lastPushAt: repo.pushed_at,
      isFork: !!repo.fork,
      createdAt: repo.created_at,
      stars: repo.stargazers_count,
    };
    if (!within()) {
      skipped++;
      return base;
    }

    let first: GhResponse<RawCommit[]>;
    try {
      first = await client.get<RawCommit[]>(`/repos/${repo.full_name}/commits`, {
        author: login,
        since: b.start,
        until: b.end,
        per_page: 100,
      });
    } catch (err) {
      if (err instanceof GhError && (err.kind === "rate-limit" || err.status === 409)) {
        skipped++;
        return base;
      }
      throw err;
    }

    const rows = first.data ?? [];
    const last = first.lastPage ?? (rows.length ? 1 : 0);
    let total = rows.length;

    if (last > 1 && within()) {
      // one more call to the final page turns an estimate into an exact count
      try {
        const tail = await client.get<RawCommit[]>(`/repos/${repo.full_name}/commits`, {
          author: login,
          since: b.start,
          until: b.end,
          per_page: 100,
          page: last,
        });
        const tailRows = tail.data ?? [];
        total = (last - 1) * 100 + tailRows.length;
      } catch {
        total = (last - 1) * 100 + rows.length;
      }
    } else if (last >= 100) {
      total = Math.max(total, last * 100);
    }

    stamps.set(
      key,
      rows.map((c) => c.commit?.committer?.date ?? c.commit?.author?.date ?? "").filter(Boolean),
    );
    const dates = stamps.get(key) ?? [];
    return {
      ...base,
      commits: total,
      sampledCommits: dates.length,
      firstPushAt: dates.at(-1) ?? null,
    };
  };

  // walk in batches so the progress bar reflects real work
  for (let i = 0; i < candidates.length; i += 6) {
    const batch = candidates.slice(i, i + 6);
    const out = await Promise.all(batch.map(scan));
    for (const hit of out) if (hit.commits > 0) hits.push(hit);
    emit({
      phase: "commits",
      done: 3,
      total: 6,
      current: `${Math.min(i + 6, candidates.length)}/${candidates.length}`,
      requestsUsed: client.requests,
    });
  }

  hits.sort((a, b2) => b2.commits - a.commits);
  const ranked = hits;

  /* 5. deepen the busiest repos so the time histograms are honest --- */
  emit({ phase: "detail", done: 4, total: 6, current: null, requestsUsed: client.requests });
  const deepCount = 8;
  for (const hit of ranked.slice(0, deepCount)) {
    const key = hit.full.toLowerCase();
    const known = stamps.get(key) ?? [];
    const last = Math.ceil(hit.commits / 100);
    let page = 2;
    while (page <= last && page <= 10 && within()) {
      try {
        const res = await client.get<RawCommit[]>(`/repos/${hit.full}/commits`, {
          author: login,
          since: b.start,
          until: b.end,
          per_page: 100,
          page,
        });
        const rows = res.data ?? [];
        known.push(
          ...rows
            .map((c) => c.commit?.committer?.date ?? c.commit?.author?.date ?? "")
            .filter(Boolean),
        );
        if (rows.length < 100) break;
      } catch {
        break;
      }
      page++;
    }
    stamps.set(key, known);
    hit.sampledCommits = known.length;
  }

  /* 6. languages + lines changed ---------------------------------- */
  const langBytes = new Map<string, number>();
  for (const hit of ranked.slice(0, 12)) {
    if (!within()) break;
    try {
      const res = await client.get<Record<string, number>>(`/repos/${hit.full}/languages`);
      const map = res.data ?? {};
      const bytes = Object.values(map).reduce((s, n) => s + (n || 0), 0) || 1;
      for (const [name, size] of Object.entries(map)) {
        // credit the repo's language mix in proportion to how hard the user pushed it
        const weight = (size / bytes) * hit.commits;
        langBytes.set(name, (langBytes.get(name) ?? 0) + weight);
      }
    } catch {
      /* a repo with no detectable language returns {} */
    }
  }

  let additions = 0;
  let deletions = 0;
  let linesKnown = false;
  for (const hit of ranked.slice(0, 6)) {
    if (!within()) break;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await client.get<RawContributor[]>(
          `/repos/${hit.full}/stats/contributors`,
        );
        if (res.status === 202) {
          await sleep(attempt === 0 ? 2500 : 5000);
          continue;
        }
        const rows = res.data ?? [];
        const mine = rows.find((r) => r.author?.login?.toLowerCase() === login.toLowerCase());
        for (const wk of mine?.weeks ?? []) {
          if (!inYear(new Date(wk.w * 1000).toISOString(), year)) continue;
          additions += wk.a;
          deletions += wk.d;
          linesKnown = true;
        }
        break;
      } catch {
        break;
      }
    }
  }

  /* 7. search + stars --------------------------------------------- */
  emit({ phase: "social", done: 5, total: 6, current: null, requestsUsed: client.requests });
  const range = `${year}-01-01..${year}-12-31`;
  const search = async (qual: string): Promise<number> => {
    if (!within()) return 0;
    try {
      const res = await client.get<{ total_count: number }>("/search/issues", {
        q: `${qual} created:${range}`,
        per_page: 1,
      });
      return res.data?.total_count ?? 0;
    } catch {
      return 0;
    }
  };

  const [prsOpened, issuesOpened, prsMerged, reviewsGiven] = await Promise.all([
    search(`is:pr author:${login}`),
    search(`is:issue author:${login}`),
    search(`is:pr author:${login} is:merged`),
    search(`is:review reviewed-by:${login}`),
  ]);

  /* How long this person has been coding, taken from the work and not the
     signup. Commit search is the only public call that returns an old commit
     without walking every repository they have ever touched, and both of these
     ask for exactly one row. */
  let oldestCommitAt: string | null = null;
  if (within()) {
    try {
      const res = await client.get<{
        items?: { commit?: { committer?: { date?: string } } }[];
      }>("/search/commits", {
        q: `author:${login}`,
        sort: "committer-date",
        order: "asc",
        per_page: 1,
      });
      oldestCommitAt = res.data?.items?.[0]?.commit?.committer?.date ?? null;
    } catch {
      /* commit search skips forks and anything it never indexed */
    }
  }
  /* The same call answers a second question for free. Sorting the account's own
     repositories oldest-first and taking a full page means one request returns
     not only the first one but the years they appeared in — which is what tells a
     seven-year trail with two quiet years apart from seven years of work. */
  let oldestRepoAt: string | null = null;
  let repoYears: number[] = [];
  let repoYearsComplete = false;
  if (within()) {
    try {
      const res = await client.get<{ items?: { created_at?: string }[] }>(
        "/search/repositories",
        {
          q: `user:${login} fork:false`,
          sort: "created",
          order: "asc",
          per_page: 100,
        },
      );
      const items = res.data?.items ?? [];
      const years = new Set<number>();
      for (const item of items) {
        const at = item.created_at ? Date.parse(item.created_at) : NaN;
        if (Number.isFinite(at)) years.add(new Date(at).getUTCFullYear());
      }
      repoYears = [...years].sort((x, y) => x - y);
      // a full page means newer repositories were cut, so the list is not a census
      repoYearsComplete = items.length < 100;
      oldestRepoAt = items[0]?.created_at ?? null;
    } catch {
      /* the account may own nothing searchable */
    }
  }

  let reposCreated = 0;
  if (within()) {
    try {
      const res = await client.get<{ total_count: number }>("/search/repositories", {
        q: `user:${login} created:${range}`,
        per_page: 1,
      });
      reposCreated = res.data?.total_count ?? 0;
    } catch {
      reposCreated = eventBuckets.created;
    }
  }

  let starsGiven = 0;
  let mostStarred: { full: string; stars: number } | null = null;
  let totalStarsOnOwned = 0;
  try {
    for (let page = 1; page <= 6 && within(); page++) {
      const res = await client.get<RawStar[]>(`/users/${login}/starred`, {
        per_page: 100,
        page,
      });
      const rows = res.data ?? [];
      let outOfRange = false;
      for (const s of rows) {
        if (!s.starred_at) continue;
        if (inYear(s.starred_at, year)) {
          starsGiven++;
          // the star+json media type nests the repo under node or repo depending on endpoint
          const repo = s.node ?? s.repo;
          const stars = repo?.stargazers_count ?? 0;
          const full = repo?.full_name;
          if (full && (mostStarred === null || stars > mostStarred.stars)) {
            mostStarred = { full, stars };
          }
        } else if (new Date(s.starred_at) < new Date(b.start)) {
          outOfRange = true;
          break;
        }
      }
      if (rows.length < 100 || outOfRange) break;
    }
  } catch {
    /* starred feed optional */
  }

  for (const hit of ranked) totalStarsOnOwned += hit.stars ?? 0;

  /* 8. roll up ---------------------------------------------------- */
  emit({ phase: "done", done: 6, total: 6, current: null, requestsUsed: client.requests });

  const allStamps = [...stamps.values()].flat();
  const act = rollupActivity(allStamps, year);
  const commits = ranked.reduce((s, r) => s + r.commits, 0);
  let prevYearCommits = 0;

  // last year, measured on the busiest repos only: cheap and enough for a trend line
  for (const hit of ranked.slice(0, 6)) {
    if (!within()) break;
    try {
      const res = await client.get<RawCommit[]>(`/repos/${hit.full}/commits`, {
        author: login,
        since: b.prevStart,
        until: b.prevEnd,
        per_page: 100,
      });
      const rows = res.data ?? [];
      const last = res.lastPage ?? (rows.length ? 1 : 0);
      prevYearCommits += last > 1 ? (last - 1) * 100 + rows.length : rows.length;
    } catch {
      /* optional */
    }
  }

  const sortedLangs = [...langBytes.entries()].sort((a, b2) => b2[1] - a[1]);
  const langTotal = sortedLangs.reduce((s, [, v]) => s + v, 0) || 1;
  const languages: LanguageSlice[] = sortedLangs.slice(0, 8).map(([name, weight]) => ({
    name,
    weight,
    share: weight / langTotal,
  }));
  const coworkers = [...peers.values()]
    .sort((a, b2) => b2.hits - a.hits || a.login.localeCompare(b2.login))
    .slice(0, 6);

  return {
    year,
    identity,
    commits,
    commitsDeltaPct:
      prevYearCommits > 0 ? Math.round(((commits - prevYearCommits) / prevYearCommits) * 100) : null,
    additions: linesKnown ? additions : null,
    deletions: linesKnown ? deletions : null,
    prsOpened,
    prsMerged,
    issuesOpened,
    reviewsGiven,
    repos: ranked,
    reposTouched: ranked.length,
    reposCreated,
    starsOnOwned: totalStarsOnOwned,
    topStarred: mostStarred,
    starsGiven,
    languages,
    topLanguage: languages[0] ?? null,
    history: { oldestCommitAt, oldestRepoAt, repoYears, repoYearsComplete },
    coworkers,
    hourHistogram: act.hourHistogram,
    weekdayHistogram: act.weekdayHistogram,
    dayHistogram: act.dayHistogram,
    peakHour: act.peakHour,
    peakWeekday: act.peakWeekday,
    longestStreak: act.longestStreak,
    streakStart: act.streakStart,
    activeDays: act.activeDays,
    busiestMonth: act.busiestMonth,
    firstCommitAt: act.firstCommitAt,
    lastCommitAt: act.lastCommitAt,
    monthHistogram: act.monthHistogram,
    night: act.night,
    signals: {
      commits,
      activeDays: act.activeDays,
      reposTouched: ranked.length,
      languages: languages.length,
      topLanguageShare: languages[0]?.share ?? 0,
      prsOpened,
      prsMerged,
      issuesOpened,
      reviewsGiven,
      starsGiven,
      additions,
      deletions,
      peakHour: act.peakHour,
      longestStreak: act.longestStreak,
      createdThisYear: reposCreated,
      accountAgeDays: identity.createdAt
        ? Math.round((Date.now() - new Date(identity.createdAt).getTime()) / 86_400_000)
        : 0,
    },
    coverage: {
      reposScanned: candidates.length - skipped,
      reposSkipped: skipped,
      requestsUsed: client.requests,
      sampled: act.commits < commits * 0.9,
      linesKnown,
      rateLimitRemaining: client.rateRemaining,
    },
  };
}

/* ------------------------------------------------------------------ *
 * helpers
 * ------------------------------------------------------------------ */

export { GhError };
