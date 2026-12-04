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

/**
 * Proof of how long the person has been coding. The account creation date is the
 * weakest of these — it says when they signed up, not when they started — so the
 * beat prefers an actual commit and only falls back to the account.
 */
export interface HistorySince {
  /** oldest public commit we could find, ISO */
  oldestCommitAt: string | null;
  /** when the account's oldest public repository was created, ISO */
  oldestRepoAt: string | null;
  /** calendar years that hold at least one repository the account published */
  repoYears: number[];
  /** false when the page was full, so the year list is a cut and not a census */
  repoYearsComplete: boolean;
}

/**
 * The after-midnight hour, counted per night instead of per calendar day: a
 * commit at 01.00 on Tuesday belongs to Monday's night, so a run of nights means
 * something a run of days does not.
 */
export interface NightActivity {
  /** commits between 23.00 and 04.59 */
  commits: number;
  /** the ones past midnight proper */
  deep: number;
  /** how many separate nights carried a commit */
  nights: number;
  longestRun: number;
  runStart: string | null;
}

/** someone else whose work crossed paths with yours */
export interface Collaborator {
  login: string;
  /** shared threads and pushes, as far as the event feed can see */
  hits: number;
  via: "pr" | "issue" | "review" | "repo";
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

  /** what the account can prove about the years before this one */
  history: HistorySince;
  /** the people who show up beside your name, busiest first */
  coworkers: Collaborator[];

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
  /** the after-midnight half of the year */
  night: NightActivity;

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
