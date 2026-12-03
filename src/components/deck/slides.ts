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
  | "streak"
  | "hours"
  | "lines"
  | "shipping"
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
      kind: "taste";
      given: number;
      earned: number;
      top: { full: string; stars: number } | null;
    })
  | (Frame & { kind: "born"; created: number; kept: number; keptPct: number; year: number })
  | (Frame & {
      kind: "age";
      /** completed years of the coding history */
      years: number;
      days: number;
      /** "Agustus 2023" in the deck's own language */
      joinedLabel: string;
      /** one tick per calendar year the history spans, oldest first */
      ticks: number[];
      /** which of the two honest beginnings this is built from */
      source: "account" | "push";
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
      persona: string;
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

  const start = codingStart(stats);
  if (start) {
    /* counted to the last day of the year being wrapped, not to today: a deck
       about 2024 has to give the same answer whether it is opened now or in
       three years, and a birthday is a whole number, so the months ride beside
       it rather than inside it */
    const to = Date.UTC(stats.year + 1, 0, 1) - 1;
    const days = Math.max(0, Math.floor((to - start.ms) / 86_400_000));
    const years = Math.floor(days / 365.25);
    const joined = new Date(start.ms);
    const joinedYear = joined.getUTCFullYear();
    out.push({
      kind: "age",
      a: "#d98b2b",
      b: "#7a2f4f",
      years,
      days,
      joinedLabel: `${(locale === "id" ? MONTHS_ID : MONTHS)[joined.getUTCMonth()]} ${joinedYear}`,
      ticks: yearTicks(joinedYear, stats.year),
      source: start.source,
      stage: t(`deck.age.stages.${stageKey(years)}`),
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
    a: "#14141f",
    b: "#05050a",
    name: stats.identity.name ?? stats.identity.login,
    login: stats.identity.login,
    avatar: stats.identity.avatarUrl,
    year: stats.year,
    commits: stats.commits,
    repos: stats.reposTouched,
    days: stats.activeDays,
    streak: stats.longestStreak,
    language: stats.topLanguage?.name ?? null,
    persona: t(`persona.${pid}.name`),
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
 * Where a coding history can be proved to start. The account is the honest
 * answer; a repo's first recorded push is the fallback, and the beat says which
 * one it used rather than dressing the second up as the first.
 */
function codingStart(stats: WrappedStats): { ms: number; source: "account" | "push" } | null {
  const account = stats.identity.createdAt ? Date.parse(stats.identity.createdAt) : NaN;
  if (Number.isFinite(account)) return { ms: account, source: "account" };
  const pushes = stats.repos
    .map((r) => (r.firstPushAt ? Date.parse(r.firstPushAt) : NaN))
    .filter((n) => Number.isFinite(n));
  if (!pushes.length) return null;
  return { ms: Math.min(...pushes), source: "push" };
}

/** one mark per calendar year, oldest first, so the strip is a span, not a count */
function yearTicks(from: number, to: number): number[] {
  const out: number[] = [];
  for (let y = from; y <= to; y++) out.push(y);
  return out;
}

/**
 * How old that is in human years. The buckets are the stages a person actually
 * recognises, so the comparison lands without needing a footnote.
 */
const STAGES: [number, string][] = [
  [0, "baby"],
  [1, "toddler"],
  [3, "preschool"],
  [5, "primary"],
  [8, "upperPrimary"],
  [11, "middleSchool"],
  [13, "highSchool"],
  [16, "freshman"],
  [18, "student"],
  [22, "graduate"],
  [26, "youngPro"],
  [30, "thirties"],
  [40, "veteran"],
];

function stageKey(years: number): string {
  let key = STAGES[0][1];
  for (const [min, candidate] of STAGES) if (years >= min) key = candidate;
  return key;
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
