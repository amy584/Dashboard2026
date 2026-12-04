import { describe, expect, it } from "vitest";
import {
  buildDailyMissions,
  buildWeeklyChallenge,
  localDay,
  weekIndex,
} from "./engine";

describe("buildDailyMissions", () => {
  it("marks missions done from today's counts and names the partner", () => {
    const m = buildDailyMissions({ factsToday: 1, reelsToday: 0, gesturesToday: 2 }, "Sanne");
    expect(m).toHaveLength(3);
    expect(m.find((x) => x.key === "fact")?.done).toBe(true);
    expect(m.find((x) => x.key === "reel")?.done).toBe(false);
    expect(m.find((x) => x.key === "gesture")?.done).toBe(true);
    expect(m[0].label).toContain("Sanne");
  });
  it("falls back to 'haar' with no partner name", () => {
    const m = buildDailyMissions({ factsToday: 0, reelsToday: 0, gesturesToday: 0 }, null);
    expect(m[0].label).toContain("haar");
    expect(m.every((x) => !x.done)).toBe(true);
  });
});

describe("buildWeeklyChallenge", () => {
  it("rotates deterministically by week and tracks progress", () => {
    const a = buildWeeklyChallenge(new Date("2026-06-15T10:00:00Z"), 0);
    const b = buildWeeklyChallenge(new Date("2026-06-22T10:00:00Z"), 1);
    expect(a.title).not.toBe(b.title); // different weeks → rotated
    expect(a.progress).toBe(0);
    expect(b.progress).toBe(1);
    expect(a.xp).toBe(150);
  });
  it("computes days left in the week (Mon=7 … Sun=1)", () => {
    // 2026-06-15 is a Monday.
    expect(buildWeeklyChallenge(new Date("2026-06-15T10:00:00Z"), 0).daysLeft).toBe(7);
    // 2026-06-21 is a Sunday.
    expect(buildWeeklyChallenge(new Date("2026-06-21T10:00:00Z"), 0).daysLeft).toBe(1);
  });
});

describe("localDay / weekIndex", () => {
  it("formats an Amsterdam calendar day", () => {
    expect(localDay(new Date("2026-06-15T10:00:00Z"))).toBe("2026-06-15");
  });
  it("gives the same week index within a Mon–Sun week", () => {
    const mon = weekIndex(new Date("2026-06-15T00:00:00Z"));
    const sun = weekIndex(new Date("2026-06-21T23:00:00Z"));
    expect(mon).toBe(sun);
    expect(weekIndex(new Date("2026-06-22T00:00:00Z"))).toBe(mon + 1);
  });
});
