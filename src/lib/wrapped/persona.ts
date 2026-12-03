import type { PersonaSignals, WrappedStats } from "./types";

/**
 * Archetypes are derived from measured behaviour, never from a random pick.
 * Every persona also returns the two numbers that earned it, so the card can
 * say why instead of just flattering the visitor.
 */

export type PersonaId =
  | "fullstack"
  | "night-owl"
  | "shipper"
  | "architect"
  | "maintainer"
  | "explorer"
  | "grinder"
  | "collector";

export interface Persona {
  id: PersonaId;
  /** brand-style name, intentionally English in both locales */
  name: string;
  hue: [string, string];
}

export const PERSONAS: Record<PersonaId, Persona> = {
  fullstack: { id: "fullstack", name: "The Fullstack", hue: ["#7c3aed", "#22d3ee"] },
  "night-owl": { id: "night-owl", name: "The Night Owl", hue: ["#1b2a7a", "#7b2ff7"] },
  shipper: { id: "shipper", name: "The Shipper", hue: ["#12d6a0", "#046a78"] },
  architect: { id: "architect", name: "The Architect", hue: ["#ffb02e", "#ef3f3c"] },
  maintainer: { id: "maintainer", name: "The Maintainer", hue: ["#b7e021", "#048f72"] },
  explorer: { id: "explorer", name: "The Explorer", hue: ["#38bdf8", "#6d5cf5"] },
  grinder: { id: "grinder", name: "The Grinder", hue: ["#f43f5e", "#fb923c"] },
  collector: { id: "collector", name: "The Collector", hue: ["#fbd225", "#f8607f"] },
};

const FRONTEND = new Set([
  "TypeScript",
  "JavaScript",
  "HTML",
  "CSS",
  "SCSS",
  "Vue",
  "Svelte",
  "Astro",
  "Swift",
  "Kotlin",
  "Dart",
  "Less",
]);

const BACKEND = new Set([
  "Go",
  "Rust",
  "Python",
  "Java",
  "C#",
  "PHP",
  "Ruby",
  "C",
  "C++",
  "Elixir",
  "Haskell",
  "Zig",
  "Crystal",
  "Scala",
  "Kotlin",
  "Swift",
]);

const NIGHT_HOURS = new Set([22, 23, 0, 1, 2, 3, 4]);

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

export interface ScoredPersona extends Persona {
  score: number;
  /** the numbers that pushed this persona over the line */
  evidence: { key: string; value: number | string }[];
}

export function scorePersonas(stats: WrappedStats): ScoredPersona[] {
  const s: PersonaSignals = stats.signals;
  const names = stats.languages.map((l) => l.name);
  const hasFront = names.some((n) => FRONTEND.has(n));
  const hasBack = names.some((n) => BACKEND.has(n));

  const nightCommits = s.commits > 0 ? stats.hourHistogram.reduce((acc, n, h) => (NIGHT_HOURS.has(h) ? acc + n : acc), 0) : 0;
  const nightShare = stats.hourHistogram.reduce((a, n) => a + n, 0)
    ? nightCommits / stats.hourHistogram.reduce((a, n) => a + n, 0)
    : 0;
  const commitsPerDay = s.activeDays ? s.commits / s.activeDays : 0;
  const mergeRate = s.prsOpened ? s.prsMerged / s.prsOpened : 0;
  const reviewRatio = s.commits ? s.reviewsGiven / s.commits : 0;
  const cleanupRatio =
    s.additions + s.deletions > 0 ? s.deletions / (s.additions + s.deletions) : 0;
  const starRatio = s.commits ? s.starsGiven / s.commits : 0;
  const spread = clamp01((names.length - 1) / 5);

  const raw: Record<PersonaId, { score: number; evidence: ScoredPersona["evidence"] }> = {
    fullstack: {
      score: hasFront && hasBack ? 0.55 + spread * 0.45 : spread * 0.2,
      evidence: [
        { key: "languages", value: names.slice(0, 3).join(", ") || "—" },
        { key: "topShare", value: Math.round(s.topLanguageShare * 100) },
      ],
    },
    "night-owl": {
      score: clamp01((nightShare - 0.18) * 3) * (NIGHT_HOURS.has(s.peakHour) ? 1 : 0.55),
      evidence: [
        { key: "peakHour", value: s.peakHour },
        { key: "nightShare", value: Math.round(nightShare * 100) },
      ],
    },
    shipper: {
      score:
        clamp01(mergeRate) * 0.6 +
        clamp01(s.prsMerged / 40) * 0.25 +
        clamp01((s.prsMerged - s.prsOpened + s.prsOpened) / 60) * 0.15,
      evidence: [
        { key: "merged", value: s.prsMerged },
        { key: "mergeRate", value: Math.round(mergeRate * 100) },
      ],
    },
    architect: {
      score:
        clamp01((s.topLanguageShare - 0.45) * 2.4) * 0.6 +
        clamp01((4 - s.reposTouched) / 4) * 0.4,
      evidence: [
        { key: "topShare", value: Math.round(s.topLanguageShare * 100) },
        { key: "repos", value: s.reposTouched },
      ],
    },
    maintainer: {
      score:
        clamp01(reviewRatio * 4) * 0.55 +
        clamp01((cleanupRatio - 0.35) * 3) * 0.3 +
        clamp01(s.issuesOpened / 30) * 0.15,
      evidence: [
        { key: "reviews", value: s.reviewsGiven },
        { key: "deletions", value: s.deletions },
      ],
    },
    explorer: {
      score:
        clamp01(s.reposTouched / 25) * 0.5 +
        clamp01(names.length / 7) * 0.3 +
        clamp01(s.createdThisYear / 10) * 0.2,
      evidence: [
        { key: "repos", value: s.reposTouched },
        { key: "created", value: s.createdThisYear },
      ],
    },
    grinder: {
      score:
        clamp01(s.longestStreak / 45) * 0.55 +
        clamp01(s.activeDays / 200) * 0.3 +
        clamp01(commitsPerDay / 8) * 0.15,
      evidence: [
        { key: "streak", value: s.longestStreak },
        { key: "activeDays", value: s.activeDays },
      ],
    },
    collector: {
      score: clamp01((starRatio - 0.15) * 2) * 0.7 + clamp01(s.starsGiven / 120) * 0.3,
      evidence: [
        { key: "stars", value: s.starsGiven },
        { key: "commits", value: s.commits },
      ],
    },
  };

  return (Object.keys(raw) as PersonaId[])
    .map((id) => ({ ...PERSONAS[id], score: raw[id].score, evidence: raw[id].evidence }))
    .sort((a, b) => b.score - a.score);
}

export function pickPersona(stats: WrappedStats): {
  winner: ScoredPersona;
  runnerUp: ScoredPersona | null;
  nightShare: number;
  mergeRate: number;
  commitsPerDay: number;
} {
  const scored = scorePersonas(stats);
  const s = stats.signals;
  const nightCommits = stats.hourHistogram.reduce((acc, n, h) => (NIGHT_HOURS.has(h) ? acc + n : acc), 0);
  const sampledTotal = stats.hourHistogram.reduce((a, n) => a + n, 0) || 1;
  return {
    winner: scored[0],
    runnerUp: scored[1]?.score > 0.2 ? scored[1] : null,
    nightShare: nightCommits / sampledTotal,
    mergeRate: s.prsOpened ? s.prsMerged / s.prsOpened : 0,
    commitsPerDay: s.activeDays ? s.commits / s.activeDays : 0,
  };
}
