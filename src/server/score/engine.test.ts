import { describe, expect, it } from "vitest";
import {
  buildScoreResult,
  computeScore,
  computeStreakWeeks,
  levelForXp,
  toRoman,
} from "./engine";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const NOW = new Date("2026-06-15T10:00:00Z");
const weeksAgo = (n: number) => new Date(NOW.getTime() - n * WEEK);

describe("levelForXp / toRoman", () => {
  it("maps XP to the five tiers", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(149)).toBe(1);
    expect(levelForXp(150)).toBe(2);
    expect(levelForXp(350)).toBe(3);
    expect(levelForXp(600)).toBe(4);
    expect(levelForXp(900)).toBe(5);
    expect(levelForXp(5000)).toBe(5);
  });
  it("renders roman numerals", () => {
    expect(toRoman(4)).toBe("IV");
    expect(toRoman(1)).toBe("I");
  });
});

describe("computeScore", () => {
  it("returns the warm baseline for a brand-new user", () => {
    // No gestures yet → base 50 minus full quiet-decay (capped at 22).
    expect(computeScore([], 0, NOW)).toBe(28);
  });
  it("rewards recent activity and knowledge", () => {
    const active = computeScore(
      [weeksAgo(0), weeksAgo(1), weeksAgo(2), weeksAgo(4)],
      10,
      NOW,
    );
    const quiet = computeScore([weeksAgo(10)], 0, NOW);
    expect(active).toBeGreaterThan(quiet);
    expect(active).toBeLessThanOrEqual(100);
  });
  it("never leaves the 0–100 range", () => {
    const many = Array.from({ length: 40 }, (_, i) => weeksAgo(i % 8));
    expect(computeScore(many, 50, NOW)).toBeLessThanOrEqual(100);
    expect(computeScore([], 0, NOW)).toBeGreaterThanOrEqual(0);
  });
});

describe("computeStreakWeeks", () => {
  it("counts consecutive weeks ending now", () => {
    expect(computeStreakWeeks([weeksAgo(0), weeksAgo(1), weeksAgo(2)], NOW)).toBe(3);
  });
  it("tolerates an empty current week without breaking", () => {
    expect(computeStreakWeeks([weeksAgo(1), weeksAgo(2)], NOW)).toBe(2);
  });
  it("breaks on a gap", () => {
    expect(computeStreakWeeks([weeksAgo(0), weeksAgo(3)], NOW)).toBe(1);
  });
  it("is zero with no gestures", () => {
    expect(computeStreakWeeks([], NOW)).toBe(0);
  });
});

describe("buildScoreResult", () => {
  it("produces a coherent result with a week-over-week delta", () => {
    const r = buildScoreResult([weeksAgo(0), weeksAgo(1), weeksAgo(5)], 8, NOW);
    expect(r.score).toBeGreaterThan(0);
    expect(r.levelRoman).toBe(toRoman(r.level));
    expect(r.xp).toBe(3 * 80 + 8 * 15);
    expect(typeof r.delta).toBe("number");
    expect(r.levelProgress).toBeGreaterThanOrEqual(0);
    expect(r.levelProgress).toBeLessThanOrEqual(1);
  });
  it("caps progress and clears next-level fields at max tier", () => {
    const r = buildScoreResult(
      Array.from({ length: 20 }, (_, i) => weeksAgo(i % 8)),
      50,
      NOW,
    );
    if (r.level === 5) {
      expect(r.nextLevelName).toBeNull();
      expect(r.xpToNext).toBeNull();
      expect(r.levelProgress).toBe(1);
    }
  });
});
