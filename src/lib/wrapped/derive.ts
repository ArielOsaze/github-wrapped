import { rollupActivity, type Activity } from "./activity";

/**
 * One place that turns "something happened at this instant" into the shapes every
 * card reads. Host collectors produce points; nothing downstream knows whether a
 * point came from a GitHub commit row or a GitLab push event.
 */
export interface ActivityPoint {
  /** "owner/name" or "group/project" */
  repo: string;
  /** ISO timestamp as the host reported it */
  at: string;
  /** commits this point stands for; one GitLab push carries several */
  weight?: number;
  lines?: { add: number; del: number } | null;
}

export interface DerivedActivity extends Activity {
  /** lower-cased "group/project" -> commits seen in the wrapped year */
  perRepo: Map<string, number>;
  additions: number;
  deletions: number;
  /** false when no point carried a line count, so no card may print zero for it */
  linesKnown: boolean;
}

const key = (repo: string) => repo.toLowerCase();

export function deriveActivity(points: ActivityPoint[], year: number): DerivedActivity {
  const perRepo = new Map<string, number>();
  let additions = 0;
  let deletions = 0;
  let linesKnown = false;
  /**
   * The time math already lives in rollupActivity and the live deck depends on it,
   * so a weighted point expands into that many stamps at the same instant instead
   * of starting a second implementation that can drift away from the first.
   */
  const stamps: string[] = [];

  for (const p of points) {
    if (!p.at) continue;
    const when = new Date(p.at);
    if (Number.isNaN(when.getTime())) continue;
    const w = p.weight ?? 1;
    const weight = Number.isFinite(w) ? Math.max(1, Math.round(w)) : 1;
    // Every valid point expands, in-year or not. rollupActivity owns the year filter
    // for its buckets and deliberately keeps the whole span for firstCommitAt/lastCommitAt,
    // so dropping an out-of-year point here would quietly move the record range to Jan 1.
    for (let i = 0; i < weight; i++) stamps.push(p.at);
    if (when.getFullYear() !== year) continue;
    const k = key(p.repo);
    perRepo.set(k, (perRepo.get(k) ?? 0) + weight);
    if (p.lines) {
      additions += p.lines.add;
      deletions += p.lines.del;
      linesKnown = true;
    }
  }

  return { ...rollupActivity(stamps, year), perRepo, additions, deletions, linesKnown };
}
