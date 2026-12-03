import Link from "next/link";
import { getCurrentUser } from "@/server/db";
import { getScoreDetail, type Contributor } from "@/server/score/engine";
import { dict, t } from "@/lib/i18n";
import { ScoreGauge } from "@/components/ScoreGauge";

export const dynamic = "force-dynamic";

/** Score detail (§redesign): the tap-through of the Attent Score. */
export default async function ScorePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const d = await getScoreDetail(user.id);

  const deltaText =
    d.delta !== 0 ? `${d.delta > 0 ? "▲" : "▼"} ${Math.abs(d.delta)} deze week` : null;
  const trendMax = Math.max(100, ...d.trend);

  return (
    <div className="animate-fade-up space-y-4 pb-4">
      <div className="mb-1 flex items-center gap-3">
        <Link
          href="/"
          aria-label={dict.common.back}
          className="flex h-10 w-10 items-center justify-center rounded-[13px] border border-hair bg-white/5"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <h1 className="text-lg font-extrabold tracking-[-0.01em]">{dict.score.title}</h1>
      </div>

      {/* Gauge */}
      <section className="relative overflow-hidden rounded-3xl border border-hair bg-surf p-4">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-bold text-mut">{dict.score.flow}</p>
          <p className="text-xs font-bold text-blue-light">{dict.score.thisWeek}</p>
        </div>
        <ScoreGauge value={d.score} radius={82} deltaText={deltaText} />
      </section>

      {/* Contributors */}
      <section>
        <h2 className="mb-2.5 px-0.5 text-[14.5px] font-extrabold">{dict.score.whatCounts}</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {d.contributors.map((c) => (
            <ContributorTile key={c.key} c={c} />
          ))}
        </div>
      </section>

      {/* 8-week trend */}
      <section>
        <div className="mb-2.5 flex items-baseline justify-between px-0.5">
          <h2 className="text-[14.5px] font-extrabold">{dict.score.last8}</h2>
          {d.delta !== 0 && (
            <span className={`text-xs font-bold ${d.delta > 0 ? "text-good" : "text-warn"}`}>
              {d.delta > 0 ? "▲" : "▼"} {Math.abs(d.delta)}
            </span>
          )}
        </div>
        <div className="rounded-2xl border border-hair bg-surf p-4">
          <div className="flex h-16 items-end gap-1.5">
            {d.trend.map((v, i) => {
              const last = i === d.trend.length - 1;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-t-[3px] ${
                    last
                      ? "bg-gradient-to-b from-blue-light to-blue"
                      : "bg-gradient-to-b from-[#39527f] to-[#2a3d5e]"
                  }`}
                  style={{ height: `${Math.max(6, (v / trendMax) * 100)}%` }}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Rank */}
      <Link
        href="/rank"
        className="flex items-center gap-3.5 rounded-2xl border border-hair bg-surf p-4 transition active:scale-[0.99]"
      >
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[13px] bg-gradient-to-br from-blue to-[#1d3f8f] text-[17px] font-extrabold text-white">
          {d.levelRoman}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold">{d.levelName}</p>
          <p className="mt-0.5 text-xs text-mut">
            {d.xpToNext && d.nextLevelName
              ? t(dict.score.toNext, { n: d.xpToNext, name: d.nextLevelName })
              : dict.score.atMax}
          </p>
        </div>
        <div className="flex-shrink-0 text-right">
          <p className="text-[15px] font-extrabold tabular-nums">
            {d.xp}
            {d.xpForNextLevel !== null && (
              <span className="text-faint">/{d.xp - d.xpIntoLevel + (d.xpForNextLevel ?? 0)}</span>
            )}
          </p>
          <p className="text-[11px] text-mut">XP</p>
        </div>
      </Link>
    </div>
  );
}

function ContributorTile({ c }: { c: Contributor }) {
  const label =
    c.key === "aandacht"
      ? dict.score.aandacht
      : c.key === "timing"
        ? dict.score.timing
        : dict.score.verrassing;
  const { status, color, bg, stroke } = statusFor(c.value);
  const icon =
    c.key === "aandacht"
      ? "M12 21s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 11c0 5.5-7 10-7 10z"
      : c.key === "timing"
        ? "M12 7v5l3 2"
        : "M12 3v18M3 12h18M6 6l12 12M18 6L6 18";
  return (
    <div className="rounded-2xl border border-hair bg-surf p-3.5 text-center">
      <div className={`mx-auto mb-2.5 flex h-8 w-8 items-center justify-center rounded-[10px] ${bg}`}>
        {c.key === "timing" ? (
          <svg viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <circle cx="12" cy="12" r="9" />
            <path d={icon} />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d={icon} />
          </svg>
        )}
      </div>
      <p className="text-[11.5px] font-bold text-mut">{label}</p>
      <p className={`mt-0.5 text-[13px] font-extrabold ${color}`}>{status}</p>
    </div>
  );
}

function statusFor(value: number): {
  status: string;
  color: string;
  bg: string;
  stroke: string;
} {
  if (value >= 70)
    return { status: dict.score.statusStrong, color: "text-good", bg: "bg-good/15", stroke: "#43D08A" };
  if (value >= 45)
    return { status: dict.score.statusGood, color: "text-blue-light", bg: "bg-blue/15", stroke: "#79A6FF" };
  return { status: dict.score.statusMehLabel, color: "text-warn", bg: "bg-warn/15", stroke: "#F2B14C" };
}
