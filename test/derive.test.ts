import { describe, expect, it } from "vitest";
import { rollupActivity } from "@/lib/wrapped/activity";
import { deriveActivity, type ActivityPoint } from "@/lib/wrapped/derive";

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
    // (getDay() = 1) to index 0 — a naive getDay() - 1 would not crash: it writes
    // a "-1" own property holding NaN, and the toEqual array comparison catches it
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

const stamps = [
  `${YEAR}-01-04T09:00:00`,
  `${YEAR}-01-05T23:30:00`,
  `${YEAR}-02-11T02:10:00`,
  `${YEAR}-02-12T02:10:00`,
  `${YEAR}-02-13T02:10:00`,
  `${YEAR}-07-01T14:00:00`,
];

const asPoints = (repo: string): ActivityPoint[] => stamps.map((at) => ({ repo, at }));

describe("deriveActivity", () => {
  it("agrees with rollupActivity when every point weighs one", () => {
    const derived = deriveActivity(asPoints("g/p"), YEAR);
    expect(derived).toMatchObject(rollupActivity(stamps, YEAR));
  });

  it("counts a push carrying several commits", () => {
    const act = deriveActivity(
      [{ repo: "g/p", at: `${YEAR}-05-05T18:00:00`, weight: 4 }],
      YEAR,
    );
    expect(act.commits).toBe(4);
    expect(act.activeDays).toBe(1);
    expect(act.perRepo.get("g/p")).toBe(4);
  });

  it("drops points outside the wrapped year instead of counting them", () => {
    const act = deriveActivity(
      [
        { repo: "g/p", at: `${YEAR}-05-05T18:00:00`, weight: 2 },
        { repo: "g/q", at: `${YEAR - 1}-05-05T18:00:00`, weight: 9 },
      ],
      YEAR,
    );
    expect(act.commits).toBe(2);
    expect(act.perRepo.size).toBe(1);
    expect(act.perRepo.has("g/q")).toBe(false);
    // paritas dengan rollupActivity: titik lintas tahun tetap menahan rentang,
    // dan bobotnya tidak boleh bocor ke satu pun bucket
    expect(act.firstCommitAt).toBe(`${YEAR - 1}-05-05T18:00:00`);
    expect(act.dayHistogram).toEqual({ [`${YEAR}-05-05`]: 2 });
  });

  it("ignores a point without a readable instant and never weighs a broken count", () => {
    const act = deriveActivity(
      [
        { repo: "g/p", at: "" },
        { repo: "g/p", at: "bukan tanggal" },
        { repo: "g/p", at: `${YEAR}-05-05T18:00:00`, weight: Number.NaN },
        { repo: "g/q", at: `${YEAR}-05-06T18:00:00`, weight: Number.POSITIVE_INFINITY },
      ],
      YEAR,
    );
    expect(act.commits).toBe(2);
    expect(act.perRepo).toEqual(new Map([["g/p", 1], ["g/q", 1]]));
  });

  it("keeps line totals only when some point carried them", () => {
    const withLines = deriveActivity(
      [{ repo: "g/p", at: `${YEAR}-05-05T18:00:00`, lines: { add: 30, del: 10 } }],
      YEAR,
    );
    expect(withLines).toMatchObject({ additions: 30, deletions: 10, linesKnown: true });
    expect(deriveActivity(asPoints("g/p"), YEAR)).toMatchObject({
      additions: 0,
      deletions: 0,
      linesKnown: false,
    });
  });

  it("normalizes the repo key so My/Proj and my/proj are one repo", () => {
    const act = deriveActivity(
      [
        { repo: "My/Proj", at: `${YEAR}-05-05T18:00:00` },
        { repo: "my/proj", at: `${YEAR}-05-06T18:00:00` },
      ],
      YEAR,
    );
    expect([...act.perRepo.values()]).toEqual([2]);
    // yang dijanjikan tipe adalah kunci yang dinormalisasi, bukan yang pertama terlihat
    expect([...act.perRepo.keys()]).toEqual(["my/proj"]);
  });
});
