/**
 * The newest window shipped by this build. The prerendered shell never reads a
 * clock (Next refuses to prerender a route that does), so the client corrects
 * this to the real year once after mount.
 */
export const BASE_YEAR = 2026;

/** GitHub exists from 2008; anything outside the window is not a year we ran */
export function yearsFrom(year: number): number[] {
  return [year, year - 1, year - 2, year - 3];
}

export const FALLBACK_YEARS = yearsFrom(BASE_YEAR);

export function isWrapYear(value: string | null | undefined, years: number[]): boolean {
  const n = Number(value);
  return Number.isInteger(n) && n >= 2008 && n <= BASE_YEAR + 1 && years.includes(n);
}

export function nearestWrapYear(value: string | null | undefined, years: number[]): number {
  return isWrapYear(value, years) ? Number(value) : years[0];
}
