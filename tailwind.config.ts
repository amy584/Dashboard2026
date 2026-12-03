import type { Config } from "tailwindcss";

/**
 * Attent design system — dark, dual-accent (§redesign 2026).
 * Blue  = measure / structure / trust  (the Attent Score, rank, nav, calendar)
 * Terra = warmth / action / human       (gestures, streak, XP, the + button)
 * Green/amber are semantic status only (not accents).
 *
 * Legacy warm tokens (cream/stone/sand + navy) are kept so not-yet-reskinned
 * screens keep rendering until they are converted.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // ── New dark system ──────────────────────────────────────────────
        bg: "#080E1C", // app background (deep navy-ink)
        surf: "#0F1A30", // card surface
        surf2: "#13203A", // raised surface
        hair: "#1E2B46", // hairline border
        hair2: "#293A5C", // stronger border
        fg: "#F0F4FC", // primary text
        mut: "#8B99B8", // muted text
        faint: "#55617D", // faint text / disabled
        blue: { DEFAULT: "#3E74FF", light: "#79A6FF" }, // measure / structure
        terracotta: { DEFAULT: "#D9794F", light: "#EC9A72" }, // warmth / action
        good: "#43D08A",
        warn: "#F2B14C",

        // ── Legacy (pre-reskin screens) ──────────────────────────────────
        navy: "#0F2740",
        cream: "#F2ECE4",
        stone: "#7A6E63",
        sand: "#E4D9CC",
      },
      fontFamily: {
        // UI + headings for the new design: Plus Jakarta Sans.
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        // Legacy serif headline stack (old screens only).
        display: ["Canela", "var(--font-playfair)", "Georgia", "serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      maxWidth: {
        app: "440px",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "score-pop": {
          "0%": { opacity: "0", transform: "scale(0.9)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s ease-out both",
        "score-pop": "score-pop 0.6s cubic-bezier(0.22,1,0.36,1) both",
      },
    },
  },
  plugins: [],
};

export default config;
