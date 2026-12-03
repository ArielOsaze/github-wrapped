export type Year = number;

export interface Identity {
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
  followers: number;
  publicRepos: number;
  createdAt: string | null;
}

export interface RepoHit {
  /** "owner/name" */
  full: string;
  name: string;
  owner: string;
  description: string | null;
  url: string;
  language: string | null;
  /** commit count attributed to the user inside the target year */
  commits: number;
  /** sha-timestamped commits actually downloaded for the activity histogram */
  sampledCommits: number;
  additions: number | null;
  deletions: number | null;
  firstPushAt: string | null;
  lastPushAt: string | null;
  isFork: boolean;
  createdAt: string | null;
  stars: number | null;
}

export interface LanguageSlice {
  name: string;
  /** bytes of code seen across the ranked repos, weighted by the user's own commits */
  weight: number;
  share: number;
}

export interface PersonaSignals {
  commits: number;
  activeDays: number;
  reposTouched: number;
  languages: number;
  topLanguageShare: number;
  prsOpened: number;
  prsMerged: number;
  issuesOpened: number;
  reviewsGiven: number;
  starsGiven: number;
  additions: number;
  deletions: number;
  peakHour: number;
  longestStreak: number;
  createdThisYear: number;
  accountAgeDays: number;
}

export interface WrappedStats {
  year: Year;
  identity: Identity;

  commits: number;
  commitsDeltaPct: number | null;
  additions: number | null;
  deletions: number | null;

  prsOpened: number;
  prsMerged: number;
  issuesOpened: number;
  reviewsGiven: number;

  repos: RepoHit[];
  reposTouched: number;
  reposCreated: number;
  /** stars collected across the public repos the user pushed to this year */
  starsOnOwned: number;
  /** the loudest repo the user starred this year */
  topStarred: { full: string; stars: number } | null;
  starsGiven: number;

  languages: LanguageSlice[];
  topLanguage: LanguageSlice | null;

  /** 0-23 -> commit count */
  hourHistogram: number[];
  /** 0=Mon .. 6=Sun -> commit count */
  weekdayHistogram: number[];
  /** "YYYY-MM-DD" -> commit count */
  dayHistogram: Record<string, number>;

  peakHour: number;
  peakWeekday: number;
  longestStreak: number;
  streakStart: string | null;
  activeDays: number;
  busiestMonth: number;
  firstCommitAt: string | null;
  lastCommitAt: string | null;
  /** month index 0-11 -> commit count */
  monthHistogram: number[];

  signals: PersonaSignals;
  coverage: Coverage;
}

export interface Coverage {
  /** repos we managed to read commit data for */
  reposScanned: number;
  /** repos skipped because the budget ran out */
  reposSkipped: number;
  requestsUsed: number;
  /** commit rows actually downloaded, vs `commits` which is the true total */
  sampled: boolean;
  linesKnown: boolean;
  rateLimitRemaining: number | null;
}

export type HarvestPhase =
  | "idle"
  | "identity"
  | "repos"
  | "commits"
  | "detail"
  | "social"
  | "done"
  | "error";

export interface HarvestProgress {
  phase: HarvestPhase;
  done: number;
  total: number;
  current: string | null;
  requestsUsed: number;
}

export interface WrappedError {
  kind: "not-connected" | "rate-limit" | "empty" | "network" | "unknown";
  message: string;
}
