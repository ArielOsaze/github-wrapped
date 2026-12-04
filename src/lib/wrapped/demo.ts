import { rollupActivity } from "./activity";
import type { LanguageSlice, RepoHit, WrappedStats } from "./types";

/**
 * A synthetic year used for the landing preview and for anyone who wants to see
 * the deck before authorising GitHub. Deterministic, internally consistent: the
 * histograms are produced by the same rollup the live harvest runs.
 */

function lcg(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

const DEMO_REPOS: { full: string; language: string; commits: number; stars: number; blurb: string }[] = [
  { full: "aryawp/lumen-notes", language: "TypeScript", commits: 268, stars: 41, blurb: "Markdown notes app with local-first sync" },
  { full: "aryawp/arus", language: "Go", commits: 214, stars: 88, blurb: "Download manager core and queue scheduler" },
  { full: "aryawp/tuntas-desktop", language: "TypeScript", commits: 179, stars: 12, blurb: "Desktop ledger, React shell" },
  { full: "aryawp/satu-cam", language: "Python", commits: 132, stars: 26, blurb: "Multi-consumer webcam muxer" },
  { full: "aryawp/xinet-tunnel", language: "Go", commits: 96, stars: 57, blurb: "Tunnel handshake and panel transitions" },
  { full: "aryawp/walite", language: "TypeScript", commits: 74, stars: 9, blurb: "Lightweight wallet UI kit" },
  { full: "aryawp/dotfiles", language: "Shell", commits: 51, stars: 6, blurb: "Machine setup, one command" },
  { full: "aryawp/nekobox-site", language: "Astro", commits: 38, stars: 3, blurb: "Marketing site and blog" },
  { full: "aryawp/cilok-search", language: "Python", commits: 29, stars: 17, blurb: "Food stall finder prototype" },
  { full: "aryawp/obs-webrtc-lab", language: "C++", commits: 22, stars: 4, blurb: "Sub-second latency experiments" },
  { full: "aryawp/kelas-2", language: "Jupyter Notebook", commits: 18, stars: 1, blurb: "Lecture notebooks" },
  { full: "aryawp/gb-visualizer", language: "JavaScript", commits: 12, stars: 2, blurb: "Audio-reactive graphs" },
];

const LANG_MIX: [string, number][] = [
  ["TypeScript", 0.38],
  ["Go", 0.24],
  ["Python", 0.17],
  ["Shell", 0.08],
  ["C++", 0.06],
  ["Astro", 0.04],
  ["Jupyter Notebook", 0.03],
];

export function demoStats(year = 2026): WrappedStats {
  const rnd = lcg(year * 7919 + 13);
  const stamps: string[] = [];

  for (const repo of DEMO_REPOS) {
    // spread each repo's work across the year with a couple of intense weeks
    const bursts = 2 + Math.floor(rnd() * 3);
    const centres = Array.from({ length: bursts }, () => Math.floor(rnd() * 340) + 10);
    for (let i = 0; i < repo.commits; i++) {
      const centre = centres[i % centres.length];
      const offset = Math.round((rnd() + rnd() + rnd() - 1.5) * 26);
      const dayOfYear = Math.min(364, Math.max(0, centre + offset));
      const date = new Date(year, 0, 1 + dayOfYear);
      const weekday = date.getDay();
      // night-heavy distribution, weekends a little quieter
      const hourBias = weekday === 0 || weekday === 6 ? 0.15 : 0;
      const hour =
        rnd() < 0.44 + hourBias
          ? [23, 0, 1, 2, 0, 1, 22, 0, 3, 1][Math.floor(rnd() * 10)]
          : [9, 10, 11, 13, 14, 15, 16, 19, 20, 21][Math.floor(rnd() * 10)];
      date.setHours(hour, Math.floor(rnd() * 60), Math.floor(rnd() * 60), 0);
      stamps.push(date.toISOString());
    }
  }

  const act = rollupActivity(stamps, year);
  const commits = DEMO_REPOS.reduce((s, r) => s + r.commits, 0);

  const repos: RepoHit[] = DEMO_REPOS.map((r) => {
    return {
      full: r.full,
      name: r.full.split("/")[1],
      owner: r.full.split("/")[0],
      description: r.blurb,
      url: `https://github.com/${r.full}`,
      language: r.language,
      commits: r.commits,
      sampledCommits: r.commits,
      additions: Math.round(r.commits * (34 + (r.commits % 11))),
      deletions: Math.round(r.commits * (17 + (r.commits % 7))),
      firstPushAt: null,
      lastPushAt: new Date(year, 11, 14 + (r.commits % 12)).toISOString(),
      isFork: false,
      createdAt: new Date(year - 1, 3, 9).toISOString(),
      stars: r.stars,
    };
  }).sort((a, b) => b.commits - a.commits);

  const totalAdd = repos.reduce((s, r) => s + (r.additions ?? 0), 0);
  const totalDel = repos.reduce((s, r) => s + (r.deletions ?? 0), 0);
  const langTotal = LANG_MIX.reduce((s, [, v]) => s + v, 0);
  const languages: LanguageSlice[] = LANG_MIX.map(([name, share]) => ({
    name,
    weight: share * commits,
    share: share / langTotal,
  }));

  const prsOpened = 64;
  const prsMerged = 51;
  const issuesOpened = 47;
  const reviewsGiven = 33;
  const starsGiven = 118;

  return {
    year,
    identity: {
      login: "aryawp",
      name: "Ariel",
      avatarUrl: "https://avatars.githubusercontent.com/u/0?v=4",
      htmlUrl: "https://github.com/aryawp",
      followers: 128,
      publicRepos: 34,
      createdAt: new Date(year - 3, 7, 12).toISOString(),
    },
    commits,
    commitsDeltaPct: 34,
    additions: totalAdd,
    deletions: totalDel,
    prsOpened,
    prsMerged,
    issuesOpened,
    reviewsGiven,
    repos,
    reposTouched: repos.length,
    reposCreated: 7,
    starsOnOwned: repos.reduce((s, r) => s + (r.stars ?? 0), 0),
    topStarred: { full: "oven-sh/bun", stars: 72_000 },
    starsGiven,
    languages,
    topLanguage: languages[0],
    /* six years of public history behind a demo year, so the experience beat has
       something to say and the tick strip has something to count */
    history: {
      oldestCommitAt: new Date(year - 6, 4, 21, 20, 12).toISOString(),
      oldestRepoAt: new Date(year - 6, 5, 2, 9, 40).toISOString(),
      /* two of those six years published nothing, so the experience beat has a
         quiet year to subtract instead of a flat span */
      repoYears: [year - 6, year - 5, year - 3, year - 1, year],
      repoYearsComplete: true,
    },
    coworkers: [
      { login: "ramadhandp", hits: 14, via: "review" },
      { login: "nadasepty", hits: 9, via: "pr" },
      { login: "bufdep", hits: 6, via: "repo" },
      { login: "tituspras", hits: 4, via: "issue" },
      { login: "kalpanov", hits: 2, via: "pr" },
    ],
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
      reposTouched: repos.length,
      languages: languages.length,
      topLanguageShare: languages[0].share,
      prsOpened,
      prsMerged,
      issuesOpened,
      reviewsGiven,
      starsGiven,
      additions: totalAdd,
      deletions: totalDel,
      peakHour: act.peakHour,
      longestStreak: act.longestStreak,
      createdThisYear: 7,
      accountAgeDays: 1100,
    },
    coverage: {
      reposScanned: repos.length,
      reposSkipped: 0,
      requestsUsed: 0,
      sampled: false,
      linesKnown: true,
      rateLimitRemaining: null,
    },
  };
}
