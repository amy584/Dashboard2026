import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, getPartner } from "@/server/db";
import { dict, t } from "@/lib/i18n";
import { getScore } from "@/server/score/engine";
import { getMissions } from "@/server/missions/engine";
import { getOpenQuestions } from "@/server/questions/engine";
import { ScoreGauge } from "@/components/ScoreGauge";
import { MrsAsks } from "@/components/MrsAsks";

export const dynamic = "force-dynamic";

/** Home / Score (§redesign): the Attent Score leads, one move for today. */
export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const [partner, score] = await Promise.all([getPartner(user.id), getScore(user.id)]);
  const { missions, challenge, doneToday } = await getMissions(user.id, partner?.name ?? null);
  const questions = await getOpenQuestions(partner?.id ?? null, partner?.name ?? null);
  const supabase = await createClient();

  // Best available "move" for today: an active nudge's suggestion, else a
  // proactive suggestion grounded in the cheat sheet.
  const { data: activeNudge } = await supabase
    .from("nudges")
    .select("*, suggestions!nudges_suggestion_id_fkey(*)")
    .in("status", ["active", "snoozed"])
    .order("escalation_level", { ascending: false })
    .limit(1)
    .maybeSingle();

  let suggestion =
    (activeNudge as unknown as { suggestions?: SuggestionLite })?.suggestions ?? null;
  if (!suggestion) {
    const { data: proactive } = await supabase
      .from("suggestions")
      .select("id, title, body, why")
      .is("nudge_id", null)
      .eq("status", "offered")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    suggestion = (proactive as SuggestionLite) ?? null;
  }
  const moveHref = activeNudge
    ? `/outsource/${activeNudge.id}`
    : suggestion
      ? `/outsource/${suggestion.id}?type=suggestion`
      : "/her";

  const greeting = user.first_name ? `Hé ${user.first_name}` : "Hé";
  const partnerName = partner?.name ?? null;
  const deltaText =
    score.delta !== 0
      ? `${score.delta > 0 ? "▲" : "▼"} ${t(dict.home.deltaWeek, {
          delta: Math.abs(score.delta),
        })}`
      : null;

  const moments = [
    { src: "/images/moment-breakfast.png", cap: "Ontbijt op bed", when: "2 weken geleden" },
    { src: "/images/moment-dinner.png", cap: "Dinerdate", when: "vorige maand" },
    { src: "/images/moment-gift.png", cap: "Haar verrassing", when: "Sicilië" },
    { src: "/images/moment-yacht.png", cap: "Weekend weg", when: "deze zomer" },
  ];

  return (
    <div className="animate-fade-up space-y-4 pb-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#26406e] to-[#13203a] text-base font-extrabold text-blue-light">
          {(user.first_name ?? "A").slice(0, 1).toUpperCase()}
        </div>
        <div>
          <p className="text-xs font-medium text-mut">{timeGreeting()}</p>
          <p className="text-[17px] font-extrabold tracking-[-0.01em]">{greeting}</p>
        </div>
        <Link
          href="/settings"
          aria-label={dict.settings.title}
          className="relative ml-auto flex h-[42px] w-[42px] items-center justify-center rounded-[13px] border border-hair bg-white/5 text-mut"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="M6 9a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6zM10 21h4" />
          </svg>
          <span className="absolute right-2.5 top-2 h-[7px] w-[7px] rounded-full border-2 border-bg bg-terracotta" />
        </Link>
      </div>

      {/* Score gauge card → tap for the full breakdown */}
      <Link
        href="/score"
        className="relative block overflow-hidden rounded-3xl border border-hair bg-gradient-to-b from-surf2 to-surf p-4 shadow-[0_16px_40px_rgba(0,0,0,0.4)] transition active:scale-[0.99]"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-16 h-48 w-72 -translate-x-1/2 rounded-full bg-blue/40 blur-2xl"
        />
        <p className="relative text-[12.5px] font-bold text-mut">{dict.home.scoreCardLabel}</p>
        <div className="relative animate-score-pop">
          <ScoreGauge value={score.score} radius={90} deltaText={deltaText} />
        </div>
        <p className="relative -mt-1 text-center text-[13px] text-mut">
          {score.delta >= 2 ? dict.home.insightStrong : dict.home.insightBuild}
        </p>
      </Link>

      {/* Stat tiles */}
      <section className="grid grid-cols-3 gap-2.5">
        <Tile tint="terra" value={String(score.streakWeeks)} label={dict.home.streakUnit} icon="M12 3c3 3 5 5 5 9a5 5 0 01-10 0c0-2 1-3 2-4 .5 2 2 2 3 1 .5 1-1 3 0 4" />
        <Tile tint="blue" value={score.levelRoman} label={score.levelName} icon="M7 4h10l-1 7H8L7 4zM9 11v6a3 3 0 006 0v-6M5 4h2M17 4h2" />
        <Tile
          tint="terra"
          value={String(score.xp)}
          label={score.xpToNext ? t(dict.home.xpLeft, { n: score.xpToNext }) : "XP"}
          icon="M13 2L4 14h6l-1 8 9-12h-6z"
        />
      </section>

      {/* Mevrouw vraagt — build her cheat sheet by answering */}
      {questions.open.length > 0 && (
        <MrsAsks partnerId={questions.partnerId} name={questions.name} questions={questions.open.slice(0, 5)} />
      )}

      {/* Daily missions */}
      <section>
        <div className="mb-2.5 mt-1 flex items-baseline justify-between px-0.5">
          <h2 className="text-[14.5px] font-extrabold">{dict.home.missionsTitle}</h2>
          <span className="text-[11.5px] font-bold text-mut">
            {t(dict.home.missionsMeta, { done: doneToday, total: missions.length })}
          </span>
        </div>
        <div className="divide-y divide-hair rounded-2xl border border-hair bg-surf px-4">
          {missions.map((m) => (
            <div key={m.key} className="flex items-center gap-3 py-3">
              <span
                className={`flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-md border ${
                  m.done ? "border-terracotta bg-terracotta text-[#1b0d05]" : "border-faint"
                }`}
              >
                {m.done && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" className="h-2.5 w-2.5">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                )}
              </span>
              <span className={`text-[13.5px] font-medium ${m.done ? "text-faint line-through" : ""}`}>{m.label}</span>
              <span className="ml-auto text-[12px] font-extrabold text-terracotta-light">+{m.xp}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Weekly challenge */}
      <section className="relative overflow-hidden rounded-2xl border border-terracotta/40 bg-gradient-to-br from-terracotta/[0.16] to-warn/[0.05] p-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.1em] text-terracotta-light">
            ⚔ {dict.home.weekChallenge}
          </span>
          <span className="text-[13px] font-extrabold text-terracotta-light">🎁 +{challenge.xp} XP</span>
        </div>
        <h3 className="mt-2 text-[19px] font-extrabold tracking-[-0.01em]">{challenge.title}</h3>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-warn to-[#ffd27a]"
            style={{ width: `${Math.max(6, challenge.progress * 100)}%` }}
          />
        </div>
        <p className="mt-2 text-[12px] font-semibold text-[#d8c08a]">
          {t(dict.home.daysLeftShort, { n: challenge.daysLeft })} · {dict.home.spontaneous}
        </p>
      </section>

      {/* Today's move */}
      <section>
        <div className="mb-2.5 mt-1 flex items-baseline justify-between px-0.5">
          <h2 className="text-[14.5px] font-extrabold">
            De zet van <span className="text-terracotta-light">vandaag</span>
          </h2>
          {suggestion && <span className="text-[11.5px] font-extrabold text-terracotta-light">+80 XP</span>}
        </div>

        {suggestion ? (
          <Link
            href={moveHref}
            className="flex items-center gap-3 rounded-2xl border border-hair border-l-[3px] border-l-terracotta bg-surf p-3.5 transition active:scale-[0.99]"
          >
            <div className="flex h-[50px] w-[50px] flex-shrink-0 items-center justify-center rounded-[13px] bg-terracotta/15">
              <svg viewBox="0 0 24 24" fill="none" stroke="#EC9A72" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                <path d="M12 11c0-3 2-5 5-5 0 3-2 5-5 5zM12 11c0-3-2-5-5-5 0 3 2 5 5 5zM12 11v9M8 20h8" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base font-extrabold tracking-[-0.01em]">{suggestion.title}</h3>
              <p className="mt-0.5 truncate text-xs text-mut">
                {suggestion.body ?? (partnerName ? `Voor ${partnerName}` : "Een klein gebaar")}
              </p>
            </div>
            <span className="flex-shrink-0 rounded-xl bg-terracotta px-4 py-2.5 text-[13.5px] font-extrabold text-[#1b0d05] shadow-[0_8px_18px_rgba(217,121,79,0.32)]">
              {dict.home.regelHet}
            </span>
          </Link>
        ) : (
          <div className="rounded-2xl border border-hair bg-surf p-4">
            <h3 className="text-base font-extrabold">{dict.home.allSet}</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-mut">{dict.home.allSetBody}</p>
          </div>
        )}
      </section>

      {/* Moments strip */}
      <section>
        <div className="mb-2.5 mt-1 flex items-baseline justify-between px-0.5">
          <h2 className="text-[14.5px] font-extrabold">
            Jullie <span className="text-terracotta-light">momenten</span>
          </h2>
          <span className="text-[11.5px] font-bold text-mut">{dict.home.all} ›</span>
        </div>
        <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {moments.map((m) => (
            <div
              key={m.src}
              className="relative h-40 w-[132px] flex-shrink-0 overflow-hidden rounded-[18px] border border-hair shadow-[0_10px_24px_rgba(0,0,0,0.3)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.src} alt={m.cap} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-bg/90 via-transparent to-transparent" />
              <div className="absolute inset-x-3 bottom-2.5">
                <p className="text-[13px] font-extrabold text-white">{m.cap}</p>
                <p className="text-[10.5px] font-semibold text-white/70">{m.when}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

type SuggestionLite = { id: string; title: string; body: string | null; why: string | null };

function Tile({
  tint,
  value,
  label,
  icon,
}: {
  tint: "blue" | "terra";
  value: string;
  label: string;
  icon: string;
}) {
  const stroke = tint === "blue" ? "#79A6FF" : "#EC9A72";
  const bg = tint === "blue" ? "bg-blue/15" : "bg-terracotta/15";
  return (
    <div className="rounded-[18px] border border-hair bg-surf p-3.5">
      <div className={`mb-2.5 flex h-8 w-8 items-center justify-center rounded-[10px] ${bg}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d={icon} />
        </svg>
      </div>
      <p className="text-[21px] font-extrabold leading-none tracking-[-0.01em] tabular-nums">{value}</p>
      <p className="mt-1 text-[10px] font-semibold text-mut">{label}</p>
    </div>
  );
}

function timeGreeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("nl-NL", {
      hour: "numeric",
      hour12: false,
      timeZone: "Europe/Amsterdam",
    }).format(new Date()),
  );
  if (hour < 12) return dict.home.greetMorning;
  if (hour < 18) return dict.home.greetAfternoon;
  return dict.home.greetEvening;
}
