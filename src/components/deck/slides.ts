import { languageColor } from "@/lib/wrapped/harvest";
import { pickPersona, type PersonaId } from "@/lib/wrapped/persona";
import {
  MONTHS,
  MONTHS_ID,
  WEEKDAYS,
  WEEKDAYS_ID,
  WEEKDAYS_LONG,
  WEEKDAYS_ID_LONG,
  hourLabel,
} from "@/lib/wrapped/activity";
import { compact, nf, t as translate, type Locale } from "@/lib/i18n";
import type { WrappedStats } from "@/lib/wrapped/types";

export type Beat =
  | "intro"
  | "commits"
  | "language"
  | "stack"
  | "repo"
  | "home"
  | "streak"
  | "hours"
  | "night"
  | "lines"
  | "shipping"
  | "peers"
  | "taste"
  | "born"
  | "age"
  | "persona"
  | "summary";

interface Frame {
  kind: Beat;
  /** gradient stops, read straight into --s-a / --s-b */
  a: string;
  b: string;
}

export type Slide =
  | (Frame & { kind: "intro"; name: string; year: number; repos: number; days: number })
  | (Frame & {
      kind: "commits";
      value: number;
      repos: number;
      year: number;
      delta: number | null;
      perDay: number;
    })
  | (Frame & {
      kind: "language";
      lang: string;
      pct: number;
      color: string;
      second: { lang: string; pct: number; color: string } | null;
    })
  | (Frame & {
      kind: "stack";
      items: { name: string; share: number; color: string }[];
    })
  | (Frame & {
      kind: "repo";
      full: string;
      commits: number;
      desc: string | null;
      fork: boolean;
      board: { full: string; commits: number; language: string | null; color: string }[];
    })
  | (Frame & {
      kind: "home";
      /** the second busiest repository: where the side work actually lived */
      full: string;
      commits: number;
      /** its share of every commit this year */
      share: number;
      desc: string | null;
      language: string | null;
      color: string;
      /** home base commits, for the distance between the two doors */
      first: number;
    })
  | (Frame & {
      kind: "streak";
      streak: number;
      start: string | null;
      days: number;
      busiestMonth: number;
      months: readonly string[];
      /** weeks of 7 cells, -1 marks a day outside the year */
      field: number[][];
      maxDay: number;
    })
  | (Frame & {
      kind: "hours";
      histogram: number[];
      peak: number;
      peakLabel: string;
      weekday: number;
      weekdays: readonly string[];
      weekdayName: string;
      weekdayHistogram: number[];
      sampled: number;
      partial: boolean;
    })
  | (Frame & {
      kind: "night";
      commits: number;
      /** the ones past midnight proper */
      deep: number;
      /** share of every commit we could time-stamp */
      share: number;
      nights: number;
      run: number;
      runStart: string | null;
      /** the hour the person is still shipping at, when the night started */
      lateHour: number | null;
      partial: boolean;
    })
  | (Frame & { kind: "lines"; add: number | null; del: number | null; cleaner: boolean })
  | (Frame & {
      kind: "shipping";
      opened: number;
      merged: number;
      issues: number;
      reviews: number;
      mergeRate: number;
    })
  | (Frame & {
      kind: "peers";
      people: { login: string; hits: number; via: "pr" | "issue" | "review" | "repo" }[];
      reviews: number;
      merged: number;
    })
  | (Frame & {
      kind: "taste";
      given: number;
      earned: number;
      top: { full: string; stars: number } | null;
    })
  | (Frame & { kind: "born"; created: number; kept: number; keptPct: number; year: number })
  | (Frame & {
      kind: "age";
      /** the age a person at this rung usually is, which is the number on the card */
      levelAge: number;
      /** the work this reading was made from, printed so the claim can be checked */
      commits: number;
      repos: number;
      reviews: number;
      merged: number;
      /** calendar years inside the span that left no public trace at all */
      quiet: number;
      days: number;
      /** "Agustus 2023" in the deck's own language */
      joinedLabel: string;
      /** one tick per calendar year the history spans, oldest first */
      ticks: number[];
      /** which of the honest beginnings this is built from: a real commit beats a
          repository, and a repository beats the day the account was made */
      source: "commit" | "repo";
      stage: string;
    })
  | (Frame & {
      kind: "persona";
      id: PersonaId;
      name: string;
      blurb: string;
      why: string;
      runnerUp: string | null;
    })
  | (Frame & {
      kind: "summary";
      name: string;
      login: string;
      avatar: string;
      year: number;
      commits: number;
      repos: number;
      days: number;
      streak: number;
      language: string | null;
      langPct: number;
      persona: string;
      /** the year's twelve months, commit counts first to last */
      monthCounts: number[];
      monthNames: readonly string[];
      peakMonth: number;
    });

/**
 * Beats whose data is absent are dropped instead of replaced with filler copy,
 * so a quiet year reads as a shorter deck rather than an honest one padded out.
 */
export function buildSlides(stats: WrappedStats, locale: Locale): Slide[] {
  const t = (key: string, vars?: Record<string, string | number>) =>
    translate(key, locale, vars);
  const n = nf(locale);
  const out: Slide[] = [];
  const home = stats.repos[0];
  const persona = pickPersona(stats);
  const pid = persona.winner.id;

  out.push({
    kind: "intro",
    a: "#3a1d8f",
    b: "#0b0b10",
    name: stats.identity.name ?? "",
    year: stats.year,
    repos: stats.reposTouched,
    days: stats.activeDays,
  });

  out.push({
    kind: "commits",
    a: "#ff5d3b",
    b: "#ff1f6f",
    value: stats.commits,
    repos: stats.reposTouched,
    year: stats.year,
    delta: stats.commitsDeltaPct,
    perDay: Math.round((stats.commits / Math.max(1, stats.activeDays)) * 10) / 10,
  });

  if (stats.topLanguage) {
    const color = languageColor(stats.topLanguage.name);
    const runner = stats.languages[1];
    out.push({
      kind: "language",
      a: color,
      b: shade(color, -0.62),
      lang: stats.topLanguage.name,
      pct: Math.round(stats.topLanguage.share * 100),
      color,
      second: runner
        ? { lang: runner.name, pct: Math.round(runner.share * 100), color: languageColor(runner.name) }
        : null,
    });
  }

  if (stats.languages.length > 1) {
    out.push({
      kind: "stack",
      a: "#12d6a0",
      b: "#046a78",
      items: stats.languages.map((l) => ({
        name: l.name,
        share: l.share,
        color: languageColor(l.name),
      })),
    });
  }

  if (home && home.commits > 0) {
    out.push({
      kind: "repo",
      a: "#ffb02e",
      b: "#ef3f3c",
      full: home.full,
      commits: home.commits,
      desc: home.description,
      fork: home.isFork,
      board: stats.repos
        .filter((r) => r.commits > 0)
        .slice(0, 3)
        .map((r) => ({
          full: r.full,
          commits: r.commits,
          language: r.language,
          color: languageColor(r.language ?? ""),
        })),
    });
  }

  const second = stats.repos[1];
  if (second && second.commits >= 10) {
    out.push({
      kind: "home",
      a: "#2fbf9f",
      b: "#06231f",
      full: second.full,
      commits: second.commits,
      share: stats.commits ? second.commits / stats.commits : 0,
      desc: second.description,
      language: second.language,
      color: languageColor(second.language ?? ""),
      first: home?.commits ?? second.commits,
    });
  }

  out.push({
    kind: "streak",
    a: "#f43f5e",
    b: "#fb923c",
    streak: stats.longestStreak,
    start: stats.streakStart,
    days: stats.activeDays,
    busiestMonth: stats.busiestMonth,
    months: locale === "id" ? MONTHS_ID : MONTHS,
    field: dayField(stats),
    maxDay: Math.max(1, ...Object.values(stats.dayHistogram)),
  });

  out.push({
    kind: "hours",
    a: "#1b2a7a",
    b: "#6d28d9",
    histogram: stats.hourHistogram,
    peak: stats.peakHour,
    peakLabel: hourLabel(stats.peakHour, locale),
    weekday: stats.peakWeekday,
    weekdays: locale === "id" ? WEEKDAYS_ID : WEEKDAYS,
    weekdayName: (locale === "id" ? WEEKDAYS_ID_LONG : WEEKDAYS_LONG)[stats.peakWeekday],
    weekdayHistogram: stats.weekdayHistogram,
    sampled: stats.hourHistogram.reduce((s, v) => s + v, 0),
    partial: stats.coverage.sampled,
  });

  /* The night is its own beat even though the hour dial just showed it: one is
     when you are loudest, this is how late you were willing to be. Only runs
     when the window actually carried commits. */
  const timed = stats.hourHistogram.reduce((s, v) => s + v, 0);
  if (timed > 0 && stats.night.commits > 0) {
    let lateHour: number | null = null;
    for (const h of [23, 0, 1, 2, 3, 4]) {
      if (!stats.hourHistogram[h]) continue;
      if (lateHour === null || stats.hourHistogram[h] > stats.hourHistogram[lateHour]) lateHour = h;
    }
    out.push({
      kind: "night",
      a: "#5468ff",
      b: "#05070f",
      commits: stats.night.commits,
      deep: stats.night.deep,
      share: stats.night.commits / timed,
      nights: stats.night.nights,
      run: stats.night.longestRun,
      runStart: stats.night.runStart,
      lateHour,
      partial: stats.coverage.sampled,
    });
  }

  out.push({
    kind: "lines",
    a: "#7c3aed",
    b: "#e935c1",
    add: stats.additions,
    del: stats.deletions,
    cleaner:
      stats.additions !== null &&
      stats.deletions !== null &&
      stats.deletions > stats.additions,
  });

  out.push({
    kind: "shipping",
    a: "#22d3ee",
    b: "#2040c8",
    opened: stats.prsOpened,
    merged: stats.prsMerged,
    issues: stats.issuesOpened,
    reviews: stats.reviewsGiven,
    mergeRate: stats.prsOpened ? Math.round((stats.prsMerged / stats.prsOpened) * 100) : 0,
  });

  /* Pull requests count the work; this names the people. It only exists when the
     event feed actually saw somebody else, and the card says the feed is a recent
     window rather than pretending to know a whole year of colleagues. */
  if (stats.coworkers.length) {
    out.push({
      kind: "peers",
      a: "#ff9f43",
      b: "#4a1230",
      people: stats.coworkers.slice(0, 5),
      reviews: stats.reviewsGiven,
      merged: stats.prsMerged,
    });
  }

  if (stats.starsGiven > 0 || stats.starsOnOwned > 0) {
    out.push({
      kind: "taste",
      a: "#fbd225",
      b: "#f8607f",
      given: stats.starsGiven,
      earned: stats.starsOnOwned,
      top: stats.topStarred,
    });
  }

  const keptThisYear = stats.repos.filter(
    (r) => r.createdAt && new Date(r.createdAt).getFullYear() === stats.year && r.commits >= 5,
  ).length;

  out.push({
    kind: "born",
    a: "#38bdf8",
    b: "#6d5cf5",
    created: stats.reposCreated,
    kept: keptThisYear,
    keptPct: stats.reposCreated ? Math.round((keptThisYear / stats.reposCreated) * 100) : 0,
    year: stats.year,
  });

  const ageTo = Date.UTC(stats.year + 1, 0, 1) - 1;
  const span = (ms: number) => Math.max(0, Math.floor((ageTo - ms) / 86_400_000));
  const start = codingStart(stats);
  if (start) {
    /* counted to the last day of the year being wrapped, not to today: a deck
       about 2024 has to give the same answer whether it is opened now or in
       three years, and a birthday is a whole number, so the months ride beside
       it rather than inside it */
    const days = span(start.ms);
    const joined = new Date(start.ms);
    const joinedYear = joined.getUTCFullYear();
    /* the span is not the experience. a trail that starts in 2019 and publishes
       nothing until 2025 did not spend six years coding, so the years that left
       no public trace come off the number — and only when the repository list is
       a census rather than a cut page, because a missing year we never looked at
       is not a quiet year */
    const quiet = quietYears(stats, joinedYear);
    /* the trail is printed as context and nothing more. What the card is actually
       about — how professional this year's work looks — is read off the work
       itself, because a start date cannot tell a two-year regular from someone who
       pushed once a year for a decade. */
    const level = levelOf(stats);
    out.push({
      kind: "age",
      a: "#d98b2b",
      b: "#7a2f4f",
      levelAge: level.age,
      commits: stats.commits,
      repos: stats.reposTouched,
      reviews: stats.reviewsGiven,
      merged: stats.prsMerged,
      quiet,
      days,
      joinedLabel: `${(locale === "id" ? MONTHS_ID : MONTHS)[joined.getUTCMonth()]} ${joinedYear}`,
      ticks: yearTicks(joinedYear, stats.year),
      source: start.source,
      stage: t(`deck.age.stages.${level.key}`),
    });
  }

  const whyVars: Record<string, string | number> = {
    languages: String(stats.languages.length),
    topShare: String(Math.round(stats.signals.topLanguageShare * 100)),
    peakHour: hourLabel(stats.peakHour, locale),
    nightShare: String(Math.round(persona.nightShare * 100)),
    merged: n.format(stats.prsMerged),
    opened: n.format(stats.prsOpened),
    mergeRate: String(Math.round(persona.mergeRate * 100)),
    language: stats.topLanguage?.name ?? "—",
    repos: String(stats.reposTouched),
    reviews: n.format(stats.reviewsGiven),
    deleted: compact(stats.deletions ?? 0, locale),
    added: compact(stats.additions ?? 0, locale),
    streak: String(stats.longestStreak),
    days: String(stats.activeDays),
    stars: n.format(stats.starsGiven),
    commits: n.format(stats.commits),
  };

  out.push({
    kind: "persona",
    a: persona.winner.hue[0],
    b: persona.winner.hue[1],
    id: pid,
    name: t(`persona.${pid}.name`),
    blurb: t(`persona.${pid}.blurb`),
    why: t(`persona.${pid}.why`, whyVars),
    runnerUp: persona.runnerUp ? t(`persona.${persona.runnerUp.id}.name`) : null,
  });

  out.push({
    kind: "summary",
    /* the closing card is the one that leaves the app, so it wears the deck's
       loudest pair instead of near-black: the recap has to look like an event */
    a: "#ee1d52",
    b: "#5b2be0",
    name: stats.identity.name ?? stats.identity.login,
    login: stats.identity.login,
    avatar: stats.identity.avatarUrl,
    year: stats.year,
    commits: stats.commits,
    repos: stats.reposTouched,
    days: stats.activeDays,
    streak: stats.longestStreak,
    language: stats.topLanguage?.name ?? null,
    langPct: Math.round((stats.topLanguage?.share ?? 0) * 100),
    persona: t(`persona.${pid}.name`),
    monthCounts: stats.monthHistogram,
    monthNames: locale === "id" ? MONTHS_ID : MONTHS,
    peakMonth: stats.busiestMonth,
  });

  return out;
}

/* ------------------------------------------------------------------ utils */

/**
 * The year as weeks of seven days, Monday first, so a beat can show the shape
 * of a year instead of only its total. -1 is a day that is not part of the year.
 */
function dayField(stats: WrappedStats): number[][] {
  const start = Date.UTC(stats.year, 0, 1);
  const end = Date.UTC(stats.year + 1, 0, 1);
  const startDow = (new Date(start).getUTCDay() + 6) % 7;
  const weeks: number[][] = [];
  let col: number[] = [];
  for (let i = 0; i < startDow; i++) col.push(-1);
  for (let ms = start; ms < end; ms += 86_400_000) {
    col.push(stats.dayHistogram[new Date(ms).toISOString().slice(0, 10)] ?? 0);
    if (col.length === 7) {
      weeks.push(col);
      col = [];
    }
  }
  if (col.length) {
    while (col.length < 7) col.push(-1);
    weeks.push(col);
  }
  return weeks;
}

/**
 * Where the public trail begins. Only work counts: a signup date says when
 * somebody registered, not when they started coding, so an account that owns
 * nothing dated simply has no measurable trail and the card stays out.
 */
function codingStart(stats: WrappedStats): { ms: number; source: "commit" | "repo" } | null {
  const commit = stats.history?.oldestCommitAt ? Date.parse(stats.history.oldestCommitAt) : NaN;
  if (Number.isFinite(commit)) return { ms: commit, source: "commit" };
  const repo = stats.history?.oldestRepoAt ? Date.parse(stats.history.oldestRepoAt) : NaN;
  if (Number.isFinite(repo)) return { ms: repo, source: "repo" };
  const owned = stats.repos
    .map((r) => (r.createdAt ? Date.parse(r.createdAt) : NaN))
    .filter((n) => Number.isFinite(n));
  if (owned.length) return { ms: Math.min(...owned), source: "repo" };
  return null;
}

/**
 * Calendar years inside the trail that produced nothing anybody can see: no
 * repository was published that year, and no repository published that year still
 * exists in the year's own list. Only answered when the repository search came
 * back as a full census — a cut page hides years, and a hidden year is not an
 * idle one.
 */
function quietYears(stats: WrappedStats, fromYear: number): number {
  const h = stats.history;
  if (!h?.repoYears.length || !h.repoYearsComplete) return 0;
  const trace = new Set(h.repoYears);
  for (const r of stats.repos) {
    const at = r.createdAt ? Date.parse(r.createdAt) : NaN;
    if (Number.isFinite(at)) trace.add(new Date(at).getUTCFullYear());
  }
  trace.add(fromYear);
  if (stats.commits > 0) trace.add(stats.year);
  let quiet = 0;
  for (let y = fromYear + 1; y <= stats.year; y++) if (!trace.has(y)) quiet++;
  return quiet;
}

/** one mark per calendar year, oldest first, so the strip is a span, not a count */
function yearTicks(from: number, to: number): number[] {
  const out: number[] = [];
  for (let y = from; y <= to; y++) out.push(y);
  return out;
}

/**
 * How professional the public work looks, and the age somebody at that rung
 * usually is. A mid-level engineer averages about twenty-eight, so a twenty-eight
 * here means "your work reads like a mid-level's" — a comparison, never a reading
 * of a birthday. The buckets are the stages a person who writes software actually
 * passes through, because a body of repositories is not a person's age and nobody
 * who ships code is a toddler.
 */
const LEVELS: [number, string, number][] = [
  [0, "newbie", 18],
  [0.14, "secondSemester", 19],
  [0.28, "fourthSemester", 20],
  [0.42, "sixthSemester", 21],
  [0.55, "finalYear", 22],
  [0.67, "graduate", 23],
  [0.77, "junior", 25],
  [0.86, "mid", 28],
  [0.93, "senior", 31],
  [0.97, "veteran", 35],
];

/** a log-scaled 0..1 position between two rounded thresholds */
function axis(value: number, from: number, to: number): number {
  if (!Number.isFinite(value) || value <= from) return 0;
  const capped = Math.min(value, to);
  return (Math.log(capped) - Math.log(from)) / (Math.log(to) - Math.log(from));
}

/**
 * Volume, breadth and consistency carry the score; the collaboration inside it
 * decides how far up the ladder that score may reach. This split is the card's whole
 * argument — an account can push two thousand commits without one line being read
 * back, and a year like that is a very productive student rather than a
 * professional. Half the ladder stays shut until other people appear in the record.
 * The thresholds are estimates on purpose: an impression of public work, not a
 * measurement of a person.
 */
function levelOf(stats: WrappedStats): { key: string; age: number } {
  const output =
    0.5 * axis(stats.commits, 20, 1500) +
    0.28 * axis(stats.reposTouched, 1, 30) +
    0.22 * axis(stats.activeDays, 10, 220);
  const shared =
    0.4 * axis(stats.reviewsGiven, 1, 40) +
    0.3 * axis(stats.prsMerged, 1, 30) +
    0.3 * axis(stats.coworkers.length, 1, 25);
  const score = Math.min(Math.min(1, 0.5 + shared), 0.58 * output + 0.42 * shared);
  let found = LEVELS[0];
  for (const level of LEVELS) if (score >= level[0]) found = level;
  return { key: found[1], age: found[2] };
}

/** darken (amount < 0) or lighten a #rrggbb for the second gradient stop */
export function shade(hex: string, amount: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const num = parseInt(full.slice(0, 6), 16);
  const mix = (shift: number) => {
    const v = (num >> shift) & 255;
    return Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  };
  return `#${[mix(16), mix(8), mix(0)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function monthNames(locale: Locale) {
  return locale === "id" ? MONTHS_ID : MONTHS;
}
