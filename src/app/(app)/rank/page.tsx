import Link from "next/link";
import { getCurrentUser } from "@/server/db";
import { getScore, TIERS, toRoman, type ScoreResult } from "@/server/score/engine";
import { dict, t } from "@/lib/i18n";
import { LevelCrest } from "@/components/ScoreGauge";

export const dynamic = "force-dynamic";

/** Rank (§redesign): level, tier ladder, badges, friends leaderboard. */
export default async function RankPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const s = await getScore(user.id);
  const badges = buildBadges(s);
  const earned = badges.filter((b) => b.earned).length;

  return (
    <div className="animate-fade-up space-y-5 pb-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-extrabold tracking-[-0.01em]">{dict.rank.title}</h1>
      </div>

      {/* Crest + XP */}
      <div className="flex items-center gap-4">
        <LevelCrest level={s.level} />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-extrabold">{s.levelName}</p>
          <p className="mt-1 text-[12.5px] font-semibold text-mut">
            {s.xpToNext && s.nextLevelName ? (
              <>
                {t(dict.rank.toNext, { n: s.xpToNext, name: "" }).replace(/\s+$/, "")}{" "}
                <span className="text-blue-light">{s.nextLevelName}</span>
              </>
            ) : (
              dict.rank.atMax
            )}
          </p>
          <div className="mt-2.5 h-[7px] overflow-hidden rounded-full border border-hair bg-surf2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue to-blue-light"
              style={{ width: `${Math.round(s.levelProgress * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tier ladder */}
      <section>
        <div className="mb-2.5 flex items-baseline justify-between px-0.5">
          <h2 className="text-[14.5px] font-extrabold">{dict.rank.ladder}</h2>
          <span className="text-[11.5px] font-bold text-mut tabular-nums">{s.xp} XP</span>
        </div>
        <div className="rounded-2xl border border-hair bg-surf px-4">
          {TIERS.map((tier, i) => {
            const n = i + 1;
            const state = n < s.level ? "done" : n === s.level ? "cur" : "lock";
            return (
              <div
                key={tier.name}
                className="flex items-center gap-3.5 border-b border-hair py-3 last:border-b-0"
              >
                <span
                  className={`w-6 text-center text-[15px] font-extrabold ${
                    state === "cur" ? "text-terracotta-light" : state === "done" ? "text-blue-light" : "text-faint"
                  }`}
                >
                  {toRoman(n)}
                </span>
                <span
                  className={`text-[15px] font-bold ${
                    state === "cur" ? "text-terracotta-light" : state === "lock" ? "text-faint" : ""
                  }`}
                >
                  {tier.name}
                </span>
                <span className="ml-auto text-[9.5px] font-extrabold uppercase tracking-[0.1em]">
                  {state === "done" && <span className="text-faint">{dict.rank.achieved}</span>}
                  {state === "cur" && (
                    <span className="rounded-full border border-terracotta px-2 py-1 text-terracotta-light">
                      {dict.rank.now}
                    </span>
                  )}
                  {state === "lock" && s.xpToNext && n === s.level + 1 && (
                    <span className="text-faint">{t(dict.rank.xpAway, { n: s.xpToNext })}</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Badges */}
      <section>
        <div className="mb-2.5 flex items-baseline justify-between px-0.5">
          <h2 className="text-[14.5px] font-extrabold">
            <span className="text-terracotta-light">{dict.rank.badges}</span>
          </h2>
          <span className="text-[11.5px] font-bold text-mut tabular-nums">{earned} / {badges.length}</span>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {badges.map((b) => (
            <div
              key={b.key}
              className={`flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[14px] border ${
                b.earned
                  ? "border-terracotta bg-gradient-to-b from-terracotta/12 to-transparent"
                  : "border-hair bg-surf opacity-40"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke={b.earned ? "#EC9A72" : "#55617D"}
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[22px] w-[22px]"
              >
                <path d={b.earned ? b.icon : "M8 10V7a4 4 0 018 0v3M6 10h12v9H6z"} />
              </svg>
              <span className="px-1 text-center text-[8px] font-bold leading-tight text-mut">
                {b.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Leaderboard */}
      <section>
        <div className="mb-2.5 flex items-baseline justify-between px-0.5">
          <h2 className="text-[14.5px] font-extrabold">{dict.rank.leaderboard}</h2>
          <span className="text-[11.5px] font-bold text-mut">{dict.rank.thisMonth}</span>
        </div>
        <div className="rounded-2xl border border-hair bg-surf px-4 py-1">
          <div className="relative flex items-center gap-3 py-2.5 pl-3">
            <span className="absolute inset-y-2 left-0 w-[3px] rounded bg-terracotta" />
            <span className="w-5 text-center text-[13px] font-extrabold text-terracotta-light">1</span>
            <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-surf2 text-[13px] font-bold text-terracotta-light">
              {(user.first_name ?? "J").slice(0, 1).toUpperCase()}
            </span>
            <span className="text-sm font-semibold text-terracotta-light">{dict.rank.you}</span>
            <span className="ml-auto text-[13px] font-extrabold tabular-nums text-terracotta-light">
              {s.xp}
            </span>
          </div>
        </div>
        <p className="mt-2.5 px-0.5 text-[11.5px] text-faint">{dict.rank.invite}</p>
      </section>
    </div>
  );
}

type Badge = { key: string; label: string; icon: string; earned: boolean };

function buildBadges(s: ScoreResult): Badge[] {
  return [
    { key: "flowers", label: "Eerste bloemen", icon: "M12 11c0-3 2-5 5-5 0 3-2 5-5 5zM12 11c0-3-2-5-5-5 0 3 2 5 5 5zM12 11v9M8 20h8", earned: s.gestureCount >= 1 },
    { key: "birthday", label: "Verjaardag", icon: "M4 20h16v-6H4zM4 14c2-3 14-3 16 0M12 8V5", earned: s.gestureCount >= 2 },
    { key: "streak4", label: "4 wk streak", icon: "M12 3c3 3 5 5 5 9a5 5 0 01-10 0c0-2 1-3 2-4 .5 2 2 2 3 1 .5 1-1 3 0 4", earned: s.streakWeeks >= 4 },
    { key: "spontaneous", label: "Spontaan", icon: "M12 3v18M3 12h18M6 6l12 12M18 6L6 18", earned: s.gestureCount >= 3 },
    { key: "reeldate", label: "Reel → date", icon: "M4 5h16v11H9l-5 4z", earned: s.factsCount >= 5 },
    { key: "ten", label: "10 gebaren", icon: "M13 2L4 14h6l-1 8 9-12h-6z", earned: s.gestureCount >= 10 },
    { key: "weekend", label: "Weekendje", icon: "M4 20h16M6 16l12-4M8 12V7l3 1 2-4 2 5", earned: s.gestureCount >= 15 },
    { key: "legend", label: "Legend", icon: "M3 7l4 4 5-6 5 6 4-4v10H3z", earned: s.level >= 5 },
  ];
}
