import { describe, expect, it } from "vitest";
import { rollupActivity } from "@/lib/wrapped/activity";

const YEAR = 2026;

describe("rollupActivity", () => {
  it("counts one commit per stamp and keeps another year out", () => {
    const act = rollupActivity(
      [
        `${YEAR}-03-04T10:15:00`,
        `${YEAR}-03-05T10:15:00`,
        `${YEAR}-03-06T01:20:00`,
        `${YEAR - 1}-12-31T23:30:00`,
      ],
      YEAR,
    );
    expect(act.commits).toBe(3);
    expect(act.activeDays).toBe(3);
    // 01.20 belongs to the previous night, and it is past midnight proper
    expect(act.night.deep).toBe(1);
    expect(act.longestStreak).toBe(3);
    // the three whole numbers above only bind if the buckets agree with them
    expect(act.dayHistogram).toEqual({
      [`${YEAR}-03-04`]: 1,
      [`${YEAR}-03-05`]: 1,
      [`${YEAR}-03-06`]: 1,
    });
    expect(act.streakStart).toBe(`${YEAR}-03-04`);
    expect(act.night.runStart).toBe(`${YEAR}-03-05`);
    expect(act.night.commits).toBe(1);
    expect(act.busiestMonth).toBe(2);
    expect(act.hourHistogram[10]).toBe(2);
    expect(act.hourHistogram[1]).toBe(1);
  });

  it("ignores an out-of-year stamp for every bucket but leaves it in the range", () => {
    const act = rollupActivity(
      [`${YEAR}-07-09T14:00:00`, `${YEAR + 1}-01-02T03:00:00`],
      YEAR,
    );
    expect(act.commits).toBe(1);
    expect(act.activeDays).toBe(1);
    expect(act.longestStreak).toBe(1);
    expect(act.dayHistogram).toEqual({ [`${YEAR}-07-09`]: 1 });
    expect(act.busiestMonth).toBe(6);
    // the deck reads this pair as "your first and last commit of the record"
    expect(act.firstCommitAt).toBe(`${YEAR}-07-09T14:00:00`);
    expect(act.lastCommitAt).toBe(`${YEAR + 1}-01-02T03:00:00`);
    // a 03.00 stamp from the other year must not create a night here
    expect(act.night.deep).toBe(0);
    expect(act.night.nights).toBe(0);
  });

  it("splits the night window at its exact edges and per calendar week", () => {
    const act = rollupActivity(
      [
        `${YEAR}-03-04T23:30:00`,
        `${YEAR}-03-05T04:59:00`,
        `${YEAR}-03-05T05:00:00`,
        `${YEAR}-03-08T22:00:00`,
        `${YEAR}-03-09T00:30:00`,
      ],
      YEAR,
    );
    expect(act.commits).toBe(5);
    expect(act.activeDays).toBe(4);
    // 23.30 and 04.59 are inside the window, 05.00 is not
    expect(act.night.commits).toBe(3);
    expect(act.night.deep).toBe(2);
    expect(act.night.nights).toBe(2);
    // 03-04/03-05 and 03-08/03-09 are two nights apart, so no run spans them
    expect(act.night.longestRun).toBe(1);
    // and the calendar streak breaks on the same gap
    expect(act.longestStreak).toBe(2);
    expect(act.streakStart).toBe(`${YEAR}-03-04`);
  });

  it("rolls up an empty year without inventing a streak or a night", () => {
    const act = rollupActivity([], YEAR);
    expect(act.commits).toBe(0);
    expect(act.activeDays).toBe(0);
    expect(act.longestStreak).toBe(0);
    expect(act.streakStart).toBeNull();
    expect(act.firstCommitAt).toBeNull();
    expect(act.lastCommitAt).toBeNull();
    expect(act.night).toEqual({
      commits: 0,
      deep: 0,
      nights: 0,
      longestRun: 0,
      runStart: null,
    });
  });
});
