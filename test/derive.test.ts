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
    // index 0 is Monday, not Sunday: the (getDay() + 6) % 7 shift at activity.ts:96
    // makes this histogram Monday-first, so the array cell is not the weekday number
    expect(act.weekdayHistogram).toEqual([0, 0, 1, 1, 1, 0, 0]);
    expect(act.peakWeekday).toBe(2);
    expect(act.peakHour).toBe(10);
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
    // the range is deliberately not year-filtered; no slide or i18n key reads this pair today
    expect(act.firstCommitAt).toBe(`${YEAR}-07-09T14:00:00`);
    expect(act.lastCommitAt).toBe(`${YEAR + 1}-01-02T03:00:00`);
    // a 03.00 stamp from the other year must not create a night here
    expect(act.night.deep).toBe(0);
    expect(act.night.nights).toBe(0);
  });

  it("splits the night window at its exact edges and breaks a run on a calendar gap", () => {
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
    // the Sunday/Monday pair is the value of this case: Sunday is where getDay()
    // returns 0, so the (getDay() + 6) % 7 shift maps it to index 6 and Monday 03-09
    // (getDay() = 1) to index 0 — a naive getDay() - 1 would index -1 and crash
    expect(act.weekdayHistogram).toEqual([1, 0, 1, 2, 0, 0, 1]);
    expect(act.peakWeekday).toBe(3);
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
    // the histograms are always full-length zero arrays, so argMax lands on the
    // first cell rather than throwing or inventing a peak somewhere mid-range
    expect(act.peakHour).toBe(0);
    expect(act.peakWeekday).toBe(0);
  });

  it("pins the harness clock zone so hour buckets are not machine-dependent", () => {
    // this guards env: { TZ: "UTC" } in vitest.config.mts, not rollupActivity itself;
    // it lives in its own case so a removed guard fails here, not as a broken
    // hour bucket in every rollup case above
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("UTC");
  });
});
