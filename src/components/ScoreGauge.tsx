import { toRoman } from "@/server/score/engine";

type Props = {
  value: number; // 0–100
  /** radius of the arc in px (gauge scales from this) */
  radius?: number;
  strokeWidth?: number;
  showTicks?: boolean;
  deltaText?: string | null;
  className?: string;
};

/**
 * The Attent Score gauge — a half-circle meter with tick marks and a glowing
 * marker at the current value. Attent's signature data element (blue = score).
 * Pure/presentational so it renders on the server.
 */
export function ScoreGauge({
  value,
  radius = 90,
  strokeWidth = 14,
  showTicks = true,
  deltaText,
  className = "",
}: Props) {
  const R = radius;
  const pad = strokeWidth / 2 + 8;
  const cx = R + pad;
  const cy = R + pad;
  const w = (R + pad) * 2;
  const h = R + pad + strokeWidth / 2 + 6;
  const p = Math.max(0, Math.min(1, value / 100));
  const len = Math.PI * R;
  const dashoffset = len * (1 - p);

  const arc = `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`;

  // point on the arc for fraction f at radius r (180° → 0° over the top)
  const point = (f: number, r: number): [number, number] => {
    const a = Math.PI - f * Math.PI;
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  };
  const [kx, ky] = point(p, R);

  const ticks = [];
  if (showTicks) {
    const N = 22;
    for (let i = 0; i <= N; i++) {
      const f = i / N;
      const [x1, y1] = point(f, R - strokeWidth - 2);
      const [x2, y2] = point(f, R - strokeWidth - 7);
      const on = f <= p + 0.001;
      ticks.push(
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={on ? "#4C7BFF" : "#223252"}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={on ? 0.8 : 0.6}
        />,
      );
    }
  }

  const gid = `attentGauge${radius}`;

  return (
    <div
      className={`relative mx-auto ${className}`}
      style={{ width: w, height: h + 46 }}
    >
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#3E74FF" />
            <stop offset="1" stopColor="#79A6FF" />
          </linearGradient>
        </defs>
        <path d={arc} fill="none" stroke="#17233C" strokeWidth={strokeWidth} strokeLinecap="round" />
        <path
          d={arc}
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={dashoffset}
        />
        {ticks}
        <circle cx={kx} cy={ky} r={strokeWidth / 2 - 0.5} fill="#fff" />
        <circle cx={kx} cy={ky} r={strokeWidth / 2 + 4} fill="none" stroke="#79A6FF" strokeOpacity={0.5} strokeWidth={2} />
      </svg>
      <div
        className="absolute inset-x-0 flex flex-col items-center"
        style={{ top: cy - 24 }}
      >
        <div className="text-[46px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
          {Math.round(value)}
          <span className="text-base font-bold text-faint">/100</span>
        </div>
        {deltaText && (
          <div className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-good/30 bg-good/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-good">
            {deltaText}
          </div>
        )}
      </div>
    </div>
  );
}

/** Small level crest (hexagon) with the Roman numeral — used on Rank/headers. */
export function LevelCrest({ level, size = 84 }: { level: number; size?: number }) {
  return (
    <div
      className="flex flex-shrink-0 flex-col items-center justify-center text-white shadow-[0_0_28px_rgba(62,116,255,0.4)]"
      style={{
        width: size,
        height: size * 1.12,
        background: "linear-gradient(160deg,#3E74FF,#16204a)",
        clipPath: "polygon(50% 0,100% 16%,100% 70%,50% 100%,0 70%,0 16%)",
      }}
    >
      <span className="text-[9px] font-extrabold tracking-[0.2em] text-white/75">LEVEL</span>
      <span className="text-[34px] font-extrabold leading-[0.9]">{toRoman(level)}</span>
    </div>
  );
}
