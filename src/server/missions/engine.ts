/**
 * Daily missions + weekly challenge (§gamification).
 *
 * Missions are the small daily loop that brings men back. They are *derived*
 * from what the user actually did today — a fact added, a reel saved, a gesture
 * arranged — so there is no separate state to persist (and no migration). The
 * weekly challenge rotates deterministically and tracks this week's activity.
 */

const MS_WEEK = 7 * 24 * 60 * 60 * 1000;
const DONE_STATUSES = ["confirmed", "booked", "sent", "completed"];

export type Mission = {
  key: "fact" | "reel" | "gesture";
  label: string;
  xp: number;
  done: boolean;
};

export type WeeklyChallenge = {
  title: string;
  xp: number;
  daysLeft: number;
  progress: number; // 0–1
};

const WEEKLY_CHALLENGES = [
  "Verras haar zónder aanleiding",
  "Plan een date voor jullie twee",
  "Stuur haar een lief berichtje",
  "Regel iets van haar wenslijst",
] as const;

/** The local calendar date (Amsterdam) as YYYY-MM-DD. */
export function localDay(d: Date, tz = "Europe/Amsterdam"): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: tz,
  }).format(d);
}

/** Monday-aligned absolute week index (shared with the score engine). */
export function weekIndex(d: Date): number {
  return Math.floor((d.getTime() + 3 * 24 * 60 * 60 * 1000) / MS_WEEK);
}

export function buildDailyMissions(
  counts: { factsToday: number; reelsToday: number; gesturesToday: number },
  partnerName: string | null,
): Mission[] {
  const her = partnerName ?? "haar";
  return [
    { key: "fact", label: `Voeg een feitje over ${her} toe`, xp: 20, done: counts.factsToday > 0 },
    { key: "reel", label: "Bekijk één inspiratie-reel", xp: 15, done: counts.reelsToday > 0 },
    { key: "gesture", label: "Regel de zet van vandaag", xp: 30, done: counts.gesturesToday > 0 },
  ];
}

export function buildWeeklyChallenge(now: Date, gesturesThisWeek: number): WeeklyChallenge {
  const idx = weekIndex(now) % WEEKLY_CHALLENGES.length;
  // Days left until Monday (start of next week).
  const dow = (now.getUTCDay() + 6) % 7; // 0 = Monday
  const daysLeft = 7 - dow;
  return {
    title: WEEKLY_CHALLENGES[idx],
    xp: 150,
    daysLeft,
    progress: Math.min(1, gesturesThisWeek / 1),
  };
}

export type MissionsResult = { missions: Mission[]; challenge: WeeklyChallenge; doneToday: number };

/** Wire missions to live data. Never throws. */
export async function getMissions(
  userId: string,
  partnerName: string | null,
): Promise<MissionsResult> {
  const now = new Date();
  const today = localDay(now);
  const wk = weekIndex(now);
  let factsToday = 0;
  let reelsToday = 0;
  let gesturesToday = 0;
  let gesturesThisWeek = 0;

  try {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const since = new Date(now.getTime() - 2 * MS_WEEK).toISOString();

    const [{ data: partners }, { data: insp }, { data: actions }] = await Promise.all([
      supabase.from("partners").select("id, partner_facts(created_at)").eq("user_id", userId),
      supabase.from("inspiration_items").select("created_at").eq("user_id", userId).gte("created_at", since),
      supabase
        .from("actions")
        .select("status, completed_at, created_at")
        .eq("user_id", userId)
        .gte("created_at", since),
    ]);

    for (const p of partners ?? []) {
      for (const f of (p as unknown as { partner_facts?: { created_at: string }[] }).partner_facts ?? []) {
        if (localDay(new Date(f.created_at)) === today) factsToday++;
      }
    }
    for (const i of insp ?? []) {
      if (localDay(new Date(i.created_at)) === today) reelsToday++;
    }
    for (const a of actions ?? []) {
      if (!DONE_STATUSES.includes(a.status as string)) continue;
      const d = new Date(a.completed_at ?? a.created_at);
      if (localDay(d) === today) gesturesToday++;
      if (weekIndex(d) === wk) gesturesThisWeek++;
    }
  } catch {
    // New account / no DB — everything reads as not-yet-done.
  }

  const missions = buildDailyMissions({ factsToday, reelsToday, gesturesToday }, partnerName);
  return {
    missions,
    challenge: buildWeeklyChallenge(now, gesturesThisWeek),
    doneToday: missions.filter((m) => m.done).length,
  };
}
