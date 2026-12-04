"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { FactCategory } from "@/lib/supabase/types";

export type OpenQuestion = { category: FactCategory; prompt: string; placeholder: string };

/**
 * "Mevrouw vraagt" — Attent asks, in her voice, a question about the partner;
 * the man's answer is saved to her cheat sheet. Steps through the open
 * questions one at a time.
 */
export function MrsAsks({
  partnerId,
  name,
  questions,
}: {
  partnerId: string | null;
  name: string;
  questions: OpenQuestion[];
}) {
  const supabase = createClient();
  const [i, setI] = useState(0);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(0);

  const q = questions[i];
  const initial = name.slice(0, 1).toUpperCase();

  async function save() {
    if (!q || !value.trim()) return;
    setBusy(true);
    if (partnerId) {
      await supabase.from("partner_facts").insert({
        partner_id: partnerId,
        category: q.category,
        key: q.category,
        value: value.trim(),
        confidence: "manual",
        source: "manual",
      });
    }
    setSaved((s) => s + 1);
    setValue("");
    setI((n) => n + 1);
    setBusy(false);
  }

  function skip() {
    setValue("");
    setI((n) => n + 1);
  }

  // All caught up.
  if (!q) {
    return (
      <div className="rounded-2xl border border-hair bg-surf p-4">
        <div className="flex items-center gap-2.5">
          <Avatar initial={initial} />
          <p className="text-[13px] font-bold text-mut">
            {saved > 0 ? `Top — ${saved} ${saved === 1 ? "ding" : "dingen"} onthouden.` : "Je kent haar goed."}
          </p>
        </div>
        <p className="mt-2 text-[13px] text-mut">Ik vraag later weer iets. 😉</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-terracotta/35 bg-gradient-to-br from-terracotta/[0.1] to-transparent p-4">
      <div className="flex items-center gap-2.5">
        <Avatar initial={initial} />
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-terracotta-light">
            {name} vraagt zich af…
          </p>
        </div>
        <button onClick={skip} className="ml-auto text-[12px] font-bold text-faint">
          Later
        </button>
      </div>

      <p className="mt-3 text-[16.5px] font-bold leading-snug">{q.prompt}</p>

      <div className="mt-3 flex gap-2">
        <input
          className="d-field flex-1"
          placeholder={q.placeholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
        />
        <button
          onClick={save}
          disabled={busy || !value.trim()}
          className="d-btn-primary flex-shrink-0 px-5 disabled:opacity-40"
        >
          Onthoud
        </button>
      </div>
    </div>
  );
}

function Avatar({ initial }: { initial: string }) {
  return (
    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#6a4536] to-[#2c2019] text-[13px] font-extrabold text-terracotta-light">
      {initial}
    </div>
  );
}
