"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { dict, t } from "@/lib/i18n";
import type { FactCategory, PartnerFactRow, PartnerRow } from "@/lib/supabase/types";

// Display order. Dislikes get a dedicated "no-go" treatment.
const CATEGORIES: FactCategory[] = [
  "flowers",
  "food",
  "drink",
  "sizes",
  "love_language",
  "wishlist",
  "misc",
];

const ICONS: Record<FactCategory, string> = {
  flowers: "M12 11c0-3 2-5 5-5 0 3-2 5-5 5zM12 11c0-3-2-5-5-5 0 3 2 5 5 5zM12 11v9M8 20h8",
  food: "M6 3v7a3 3 0 006 0V3M9 3v18M18 3c-1.5 0-3 1.5-3 5s1.5 4 3 4v9",
  drink: "M6 3h12l-1.5 10a3 3 0 01-3 2.6h-3A3 3 0 017.5 13zM9 21h6",
  sizes: "M4 7h16M7 7V5a2 2 0 012-2h6a2 2 0 012 2v2M6 7l1 13h10l1-13",
  love_language: "M12 21s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 11c0 5.5-7 10-7 10z",
  wishlist: "M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7S9 2 6.5 3.5 9 7 12 7zM12 7s3-5 5.5-3.5S15 7 12 7z",
  misc: "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z",
  dislike: "M12 3a9 9 0 100 18 9 9 0 000-18zM6 6l12 12",
};

export function CheatSheet({ partner }: { partner: PartnerRow }) {
  const supabase = createClient();
  const [facts, setFacts] = useState<PartnerFactRow[]>([]);
  const [adding, setAdding] = useState<FactCategory | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from("partner_facts").select("*").eq("partner_id", partner.id);
    setFacts(data ?? []);
  }, [supabase, partner.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function addFact(category: FactCategory, value: string) {
    await supabase.from("partner_facts").insert({
      partner_id: partner.id,
      category,
      key: category,
      value,
      confidence: "manual",
      source: "manual",
    });
    setAdding(null);
    load();
  }
  async function remove(id: string) {
    await supabase.from("partner_facts").delete().eq("id", id);
    load();
  }
  async function confirmInferred(id: string) {
    await supabase.from("partner_facts").update({ confidence: "manual" }).eq("id", id);
    load();
  }

  const years = partner.relationship_start_date
    ? Math.max(1, Math.floor((Date.now() - new Date(partner.relationship_start_date).getTime()) / (365.25 * 864e5)))
    : null;
  const dislikes = facts.filter((f) => f.category === "dislike");
  const photo = partner.photo_url ?? "/images/moment-breakfast.png";

  return (
    <div className="animate-fade-up space-y-4 pb-4">
      {/* Photo header */}
      <div className="relative h-52 overflow-hidden rounded-[22px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt={partner.name} className="h-full w-full object-cover object-[center_30%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg/90 via-transparent to-transparent" />
        <button
          onClick={() => setAdding("misc")}
          className="absolute right-3.5 top-3.5 flex h-[34px] items-center rounded-full border border-white/20 bg-black/40 px-3.5 text-xs font-bold text-white backdrop-blur"
        >
          {dict.common.edit}
        </button>
        <div className="absolute inset-x-4 bottom-3.5">
          <h1 className="text-[26px] font-extrabold tracking-[-0.01em]">{partner.name}</h1>
          <p className="text-[13px] font-semibold text-white/80">
            {years ? t(dict.her.togetherYears, { n: years }) : dict.her.cheatSheetSub}
          </p>
        </div>
      </div>

      {/* Section header */}
      <div className="flex items-baseline justify-between px-0.5">
        <h2 className="text-[14.5px] font-extrabold">
          Wat Attent <span className="text-terracotta-light">onthoudt</span>
        </h2>
        <span className="text-[11.5px] font-bold text-mut">
          {t(dict.her.thingsCount, { n: facts.length })}
        </span>
      </div>

      {/* Fact rows */}
      <div className="space-y-2.5">
        {CATEGORIES.map((cat) => {
          const items = facts.filter((f) => f.category === cat);
          if (items.length === 0) return null;
          return <FactRow key={cat} cat={cat} items={items} onRemove={remove} onConfirm={confirmInferred} />;
        })}

        {/* No-go's */}
        <div className="rounded-[15px] border border-hair bg-surf p-3.5">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[10px] bg-warn/15">
              <svg viewBox="0 0 24 24" fill="none" stroke="#F2B14C" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                <path d={ICONS.dislike} />
              </svg>
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-mut">{dict.her.categories.dislike}</p>
            <button onClick={() => setAdding("dislike")} className="ml-auto text-xs font-bold text-terracotta-light">
              + {dict.common.add}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {dislikes.length ? (
              dislikes.map((f) => (
                <span key={f.id} className="d-pill border-warn/40 bg-warn/10 text-warn">
                  {f.value}
                  <button className="ml-0.5 opacity-70" onClick={() => remove(f.id)}>×</button>
                </span>
              ))
            ) : (
              <span className="text-[13px] text-faint">{dict.her.emptyCategory}</span>
            )}
          </div>
        </div>
      </div>

      {/* Add buttons for empty categories */}
      <div className="flex flex-wrap gap-2 px-0.5">
        {CATEGORIES.filter((c) => facts.every((f) => f.category !== c)).map((cat) => (
          <button key={cat} onClick={() => setAdding(cat)} className="d-pill text-mut">
            + {dict.her.categories[cat]}
          </button>
        ))}
      </div>

      {adding && (
        <FactAdder category={adding} onCancel={() => setAdding(null)} onSave={(v) => addFact(adding, v)} />
      )}
    </div>
  );
}

function FactRow({
  cat,
  items,
  onRemove,
  onConfirm,
}: {
  cat: FactCategory;
  items: PartnerFactRow[];
  onRemove: (id: string) => void;
  onConfirm: (id: string) => void;
}) {
  const fromReel = items.some((f) => f.source === "reel");
  return (
    <div className="flex items-center gap-3.5 rounded-[15px] border border-hair bg-surf p-3.5">
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[11px] bg-terracotta/15">
        <svg viewBox="0 0 24 24" fill="none" stroke="#EC9A72" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]">
          <path d={ICONS[cat]} />
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-mut">{dict.her.categories[cat]}</p>
        <p className="mt-0.5 truncate text-sm font-bold">{items.map((f) => f.value).join(" · ")}</p>
      </div>
      <div className="flex flex-shrink-0 items-center gap-2 text-right">
        {items.some((f) => f.confidence === "inferred") && (
          <button
            onClick={() => items.filter((f) => f.confidence === "inferred").forEach((f) => onConfirm(f.id))}
            className="text-[10px] font-bold text-blue-light"
          >
            {dict.her.confirmFact}
          </button>
        )}
        <span className="text-[10px] font-semibold text-faint">
          {fromReel ? "uit reels" : "handmatig"}
        </span>
        <button onClick={() => items.forEach((f) => onRemove(f.id))} className="text-faint">×</button>
      </div>
    </div>
  );
}

function FactAdder({
  category,
  onCancel,
  onSave,
}: {
  category: FactCategory;
  onCancel: () => void;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div
        className="w-full max-w-app animate-fade-up rounded-3xl border border-hair bg-surf p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-extrabold">{dict.her.categories[category]}</h2>
        <input
          autoFocus
          className="d-field mt-4"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={dict.her.addFact}
        />
        <div className="mt-5 flex gap-3">
          <button className="d-btn-ghost flex-1 py-3" onClick={onCancel}>
            {dict.common.cancel}
          </button>
          <button
            className="d-btn-primary flex-1 py-3 disabled:opacity-40"
            disabled={!value.trim()}
            onClick={() => onSave(value.trim())}
          >
            {dict.common.save}
          </button>
        </div>
      </div>
    </div>
  );
}
