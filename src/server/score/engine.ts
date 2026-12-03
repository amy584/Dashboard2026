/**
 * Attent Score engine (§gamification).
 *
 * Everything here is grounded in what the user actually did — completed
 * gestures (`actions`) and how well they know their partner (`partner_facts`).
 * No invented points. Pure functions are unit-tested; `getScore` wires them to
 * Supabase.
 *
 *  • Attent Score (0–100) — "jullie flow": recent gesture activity + knowledge
 *    coverage, decaying gently when it goes quiet (loss-aversion, but kind).
 *  • XP / Level — cumulative, maps to the five tiers (Rookie → Legendarisch).
 *  • Streak — consecutive ISO-weeks with at least one completed gesture.
 */

export const TIERS = [
  { name: "Rookie", minXp: 0 },
  { name: "Vaste waarde", minXp: 150 },
  { name: "Vertrouwd", minXp: 350 },
  { name: "Haar held", minXp: 600 },
  { name: "Legendarisch", minXp: 900 },
] as const;

export const XP_PER_GESTURE = 80;
export const XP_PER_FACT = 15;

const MS_WEEK = 7 * 24 * 60 * 60 * 1000;

export type ScoreResult = {
  score: number; // 0–100, the Attent Score
  delta: number; // change vs one week ago
  xp: number; // total XP
  level: number; // 1-based tier index
  levelRoman: string; // "IV"
  levelName: string; // "Haar held"
  nextLevelName: string | null; // "Legendarisch" | null at max
  xpIntoLevel: number; // XP earned within the current tier
  xpForNextLevel: number | null; // XP span of current tier (null at max)
  xpToNext: number | null; // XP remaining to next tier (null at max)
  levelProgress: number; // 0–1 within current tier
  streakWeeks: number;
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export function toRoman(n: number): string {
  return ROMAN[n - 1] ?? String(n);
}

export function levelForXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < TIERS.length; i++) {
    if (xp >= TIERS[i].minXp) level = i + 1;
  }
  return level;
}

/** Completed gestures in the last `weeks` weeks, relative to `now`. */
function countRecent(dates: Date[], now: Date, weeks: number): number {
  const cutoff = now.getTime() - weeks * MS_WEEK;
  return dates.filter((d) => d.getTime() >= cutoff && d.getTime() <= now.getTime())
    .length;
}

function weeksSinceLast(dates: Date[], now: Date): number {
  if (dates.length === 0) return 99;
  const last = Math.max(...dates.map((d) => d.getTime()));
  return Math.max(0, (now.getTime() - last) / MS_WEEK);
}

/**
 * The Attent Score (0–100). Starts at a warm baseline and reflects recent
 * effort + knowledge, decaying slowly during quiet spells.
 */
export function computeScore(
  gestureDates: Date[],
  factsCount: number,
  now: Date,
): number {
  const base = 50;
  const recent = countRecent(gestureDates, now, 8); // last 8 weeks
  const activity = Math.min(28, recent * 7); // up to +28
  const knowledge = Math.min(15, factsCount * 1.5); // up to +15
  const decay = Math.min(22, weeksSinceLast(gestureDates, now) * 6); // gentle
  const raw = base + activity + knowledge - decay;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

/** Consecutive ISO-weeks (ending this week) that contain a completed gesture. */
export function computeStreakWeeks(gestureDates: Date[], now: Date): number {
  if (gestureDates.length === 0) return 0;
  const weekKeys = new Set(gestureDates.map((d) => isoWeekIndex(d)));
  let streak = 0;
  let cursor = isoWeekIndex(now);
  // Allow the current week to be empty without breaking the streak yet.
  if (!weekKeys.has(cursor)) cursor -= 1;
  while (weekKeys.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

/** Absolute week index (weeks since epoch, Monday-aligned). */
function isoWeekIndex(d: Date): number {
  return Math.floor((d.getTime() + 3 * 24 * 60 * 60 * 1000) / MS_WEEK);
}

export function buildScoreResult(
  gestureDates: Date[],
  factsCount: number,
  now: Date,
): ScoreResult {
  const score = computeScore(gestureDates, factsCount, now);
  const weekAgo = new Date(now.getTime() - MS_WEEK);
  const prev = computeScore(
    gestureDates.filter((d) => d.getTime() <= weekAgo.getTime()),
    factsCount,
    weekAgo,
  );
  const xp = gestureDates.length * XP_PER_GESTURE + factsCount * XP_PER_FACT;
  const level = levelForXp(xp);
  const tier = TIERS[level - 1];
  const next = TIERS[level] ?? null;
  const xpIntoLevel = xp - tier.minXp;
  const xpForNextLevel = next ? next.minXp - tier.minXp : null;
  const xpToNext = next ? next.minXp - xp : null;
  const levelProgress = xpForNextLevel ? Math.min(1, xpIntoLevel / xpForNextLevel) : 1;

  return {
    score,
    delta: score - prev,
    xp,
    level,
    levelRoman: toRoman(level),
    levelName: tier.name,
    nextLevelName: next?.name ?? null,
    xpIntoLevel,
    xpForNextLevel,
    xpToNext,
    levelProgress,
    streakWeeks: computeStreakWeeks(gestureDates, now),
  };
}

const DONE_STATUSES = ["confirmed", "booked", "sent", "completed"] as const;

/** Read the user's data and compute their live score. Never throws. */
export async function getScore(userId: string): Promise<ScoreResult> {
  const now = new Date();
  try {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();

    const since = new Date(now.getTime() - 20 * MS_WEEK).toISOString();
    const [{ data: actions }, { data: facts }] = await Promise.all([
      supabase
        .from("actions")
        .select("status, completed_at, created_at")
        .eq("user_id", userId)
        .gte("created_at", since),
      supabase
        .from("partners")
        .select("id, partner_facts(id)")
        .eq("user_id", userId),
    ]);

    const gestureDates: Date[] = (actions ?? [])
      .filter((a) => DONE_STATUSES.includes(a.status as (typeof DONE_STATUSES)[number]))
      .map((a) => new Date(a.completed_at ?? a.created_at));

    const factsCount = (facts ?? []).reduce(
      (sum, p) =>
        sum +
        ((p as unknown as { partner_facts?: unknown[] }).partner_facts?.length ?? 0),
      0,
    );

    return buildScoreResult(gestureDates, factsCount, now);
  } catch {
    // New account / no DB reachable — show a warm starting state.
    return buildScoreResult([], 0, now);
  }
}
