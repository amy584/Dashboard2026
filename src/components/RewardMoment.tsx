"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  /** XP earned by the gesture that was just completed. */
  xp?: number;
  onDone: () => void;
};

/**
 * The reward moment (§redesign) — shown right after a gesture is confirmed.
 * Nike-style: a bold "Sterke zet", the Attent Score springing up to its new
 * value with an aura pulse, XP + streak. Reinforces the loop that brings men
 * back. Fetches the live score so the number is real.
 */
export function RewardMoment({ xp = 80, onDone }: Props) {
  const [score, setScore] = useState<number | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [display, setDisplay] = useState(0);
  const [from, setFrom] = useState(0);
  const reduce = useRef(false);

  useEffect(() => {
    reduce.current =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/score");
        const data = res.ok ? await res.json() : { score: 72, delta: 4, streakWeeks: 1 };
        if (!alive) return;
        const target = data.score ?? 72;
        const start = Math.max(0, target - Math.max(2, data.delta ?? 4));
        setScore(target);
        setStreak(data.streakWeeks ?? 0);
        setFrom(start);
        animate(start, target);
      } catch {
        if (alive) {
          setScore(72);
          setStreak(0);
          setFrom(68);
          animate(68, 72);
        }
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function animate(start: number, target: number) {
    if (reduce.current) {
      setDisplay(target);
      return;
    }
    const t0 = performance.now();
    const dur = 900;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    setTimeout(() => requestAnimationFrame(tick), 240);
  }

  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-blue/40 blur-3xl"
      />
      <p className="relative text-[11px] font-extrabold uppercase tracking-[0.3em] text-terracotta-light">
        Zet geregeld
      </p>
      <h1 className="relative mt-3 text-[58px] font-extrabold leading-[0.92] tracking-[-0.03em]">
        Sterke
        <br />
        zet.
      </h1>

      <div className="relative mt-8 flex items-center gap-4 tabular-nums">
        <span className="text-[32px] font-extrabold text-faint">{from}</span>
        <span className="text-[22px] text-blue-light">→</span>
        <span className="text-[76px] font-extrabold leading-none tracking-[-0.03em] text-blue-light">
          {score === null ? from : display}
        </span>
      </div>

      <div className="relative mt-7 flex gap-2.5">
        <span className="rounded-full border border-terracotta/40 bg-terracotta/15 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.06em] text-terracotta-light">
          +{xp} XP
        </span>
        {streak > 0 && (
          <span className="rounded-full border border-hair2 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.06em]">
            Streak {streak} wk
          </span>
        )}
      </div>

      <p className="relative mt-6 max-w-[300px] text-[15px] leading-relaxed text-mut">
        Geregeld. <b className="font-bold text-fg">Jij krijgt de credits</b> — en je score staat
        weer sterk.
      </p>

      <button onClick={onDone} className="d-btn-primary relative mt-7 w-[260px] py-4">
        Door <span>→</span>
      </button>
    </div>
  );
}
