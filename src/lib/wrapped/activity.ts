/**
 * Shared rollup for commit timestamps. The live harvest and the demo dataset
 * both go through here, so the two can never drift apart.
 */

const pad = (n: number) => String(n).padStart(2, "0");

export function localDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface Activity {
  commits: number;
  dayHistogram: Record<string, number>;
  hourHistogram: number[];
  weekdayHistogram: number[];
  monthHistogram: number[];
  peakHour: number;
  peakWeekday: number;
  busiestMonth: number;
  activeDays: number;
  longestStreak: number;
  streakStart: string | null;
  firstCommitAt: string | null;
  lastCommitAt: string | null;
  night: NightRoll;
}

/** the 23.00–04.59 window, counted per night rather than per calendar day */
export interface NightRoll {
  commits: number;
  /** the ones past midnight proper */
  deep: number;
  nights: number;
  longestRun: number;
  runStart: string | null;
}

/** the night a timestamp belongs to: 01.30 on Tuesday is Monday's night */
function nightKey(iso: string): string {
  const d = new Date(iso);
  if (d.getHours() < 5) d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function argMax(arr: number[]): number {
  let best = 0;
  for (let i = 1; i < arr.length; i++) if (arr[i] > arr[best]) best = i;
  return best;
}

export function longestStreak(days: Record<string, number>): {
  length: number;
  start: string | null;
} {
  const keys = Object.keys(days).sort();
  let best = 0;
  let bestStart: string | null = null;
  let run = 0;
  let runStart: string | null = null;
  let prev: number | null = null;
  for (const key of keys) {
    const t = new Date(`${key}T00:00:00`).getTime();
    if (prev !== null && t - prev === 86_400_000) {
      run++;
    } else {
      run = 1;
      runStart = key;
    }
    prev = t;
    if (run > best) {
      best = run;
      bestStart = runStart;
    }
  }
  return { length: best, start: bestStart };
}

export function rollupActivity(stamps: string[], year: number): Activity {
  const sorted = [...stamps].filter(Boolean).sort();
  const dayHistogram: Record<string, number> = {};
  const nightDays: Record<string, number> = {};
  const hourHistogram = Array(24).fill(0);
  const weekdayHistogram = Array(7).fill(0);
  const monthHistogram = Array(12).fill(0);
  let nightCommits = 0;
  let nightDeep = 0;

  for (const iso of sorted) {
    const d = new Date(iso);
    if (d.getFullYear() !== year) continue;
    const key = localDay(iso);
    dayHistogram[key] = (dayHistogram[key] ?? 0) + 1;
    hourHistogram[d.getHours()]++;
    weekdayHistogram[(d.getDay() + 6) % 7]++;
    monthHistogram[d.getMonth()]++;
    // 23.00 through 04.59 is one working window: a deck about staying up needs
    // the commit at 01.20 as much as the one at 23.40, and neither of them the
    // eight-hour block of daylight in between
    if (d.getHours() >= 23 || d.getHours() < 5) {
      nightCommits++;
      if (d.getHours() < 5) nightDeep++;
      const nk = nightKey(iso);
      nightDays[nk] = (nightDays[nk] ?? 0) + 1;
    }
  }

  const streak = longestStreak(dayHistogram);
  const nights = longestStreak(nightDays);
  return {
    commits: sorted.filter((iso) => new Date(iso).getFullYear() === year).length,
    dayHistogram,
    hourHistogram,
    weekdayHistogram,
    monthHistogram,
    peakHour: argMax(hourHistogram),
    peakWeekday: argMax(weekdayHistogram),
    busiestMonth: argMax(monthHistogram),
    activeDays: Object.keys(dayHistogram).length,
    longestStreak: streak.length,
    streakStart: streak.start,
    firstCommitAt: sorted[0] ?? null,
    lastCommitAt: sorted.at(-1) ?? null,
    night: {
      commits: nightCommits,
      deep: nightDeep,
      nights: Object.keys(nightDays).length,
      longestRun: nights.length,
      runStart: nights.start,
    },
  };
}

export function hourLabel(hour: number, locale: string): string {
  const d = new Date(2026, 0, 1, hour, 0, 0);
  if (locale === "id") {
    // Indonesian reads the hour as a clock time, not a bare number: "00" on its
    // own looks like a placeholder, "00.00" reads as midnight
    return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  }
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: true }).format(d);
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const WEEKDAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;
/** the bars need three letters; a sentence about your day needs the whole word */
export const WEEKDAYS_LONG = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
] as const;
export const WEEKDAYS_ID_LONG = [
  "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu",
] as const;
export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
export const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;
