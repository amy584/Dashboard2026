"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { dict, t } from "@/lib/i18n";
import type { InspirationCategory, InspirationItemRow } from "@/lib/supabase/types";

interface Preview {
  platform: string;
  source_url: string;
  media_thumbnail_url: string | null;
  caption_text: string | null;
  place_name: string | null;
  place_city: string | null;
  category: InspirationCategory;
  extracted_json: Record<string, unknown>;
}

const CATEGORIES: InspirationCategory[] = ["restaurant", "flowers", "travel", "gift", "other"];
const CAT_LABEL: Record<InspirationCategory, string> = {
  restaurant: "restaurant",
  flowers: "bloemen",
  travel: "reisidee",
  gift: "wishlist",
  other: "idee",
};

export function InspirationBoard({ partnerId }: { partnerId: string | null }) {
  const supabase = createClient();
  const [url, setUrl] = useState("");
  const [parsing, setParsing] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [items, setItems] = useState<InspirationItemRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [learned, setLearned] = useState<number | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("inspiration_items")
      .select("*")
      .order("created_at", { ascending: false });
    setItems(data ?? []);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function ingest() {
    setParsing(true);
    setError(null);
    try {
      const res = await fetch("/api/inspiration/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) throw new Error("Kon de link niet ophalen. Vul handmatig in.");
      setPreview(await res.json());
    } catch (err) {
      setError((err as Error).message);
      setPreview({
        platform: /instagram/.test(url) ? "instagram" : "other",
        source_url: url,
        media_thumbnail_url: null,
        caption_text: null,
        place_name: null,
        place_city: null,
        category: "other",
        extracted_json: {},
      });
    } finally {
      setParsing(false);
    }
  }

  async function savePreview(p: Preview) {
    const res = await fetch("/api/inspiration/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_url: p.source_url,
        platform: p.platform,
        media_thumbnail_url: p.media_thumbnail_url,
        caption_text: p.caption_text,
        place_name: p.place_name,
        place_city: p.place_city,
        category: p.category,
        extracted_json: p.extracted_json,
      }),
    });
    const data = res.ok ? await res.json() : { savedFacts: 0 };
    setLearned(data.savedFacts ?? 0);
    setPreview(null);
    setUrl("");
    load();
  }

  async function toFact(item: InspirationItemRow) {
    if (!partnerId) return;
    const value = item.place_name
      ? `${item.place_name}${item.place_city ? `, ${item.place_city}` : ""}`
      : (item.caption_text ?? "");
    if (!value) return;
    await supabase.from("partner_facts").insert({
      partner_id: partnerId,
      category: item.category === "restaurant" ? "food" : item.category === "flowers" ? "flowers" : "wishlist",
      key: item.category,
      value,
      confidence: "inferred",
      source: "reel",
    });
  }

  const totalFacts = items.length; // learned items count proxy

  return (
    <div className="animate-fade-up space-y-4 pb-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-extrabold tracking-[-0.01em]">{dict.inspiration.title}</h1>
      </div>

      {/* Paste bar */}
      <div className="rounded-[15px] border border-dashed border-hair2 bg-surf p-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[10px] bg-blue/15">
            <svg viewBox="0 0 24 24" fill="none" stroke="#79A6FF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]">
              <path d="M9 15l6-6M10 7h5a4 4 0 010 8h-1M14 17H9a4 4 0 010-8h1" />
            </svg>
          </div>
          <input
            className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-fg outline-none placeholder:text-faint"
            placeholder={dict.inspiration.pastePlaceholder}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          {url && (
            <button
              className="d-btn-primary flex-shrink-0 py-2.5 text-[13px]"
              disabled={parsing}
              onClick={ingest}
            >
              {parsing ? dict.inspiration.parsing : dict.inspiration.parse}
            </button>
          )}
        </div>
      </div>

      {/* Learned line */}
      <div className="flex items-center gap-2 px-0.5 text-[13px] font-bold text-terracotta-light">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
        </svg>
        Attent onthield <b className="mx-0.5 text-fg">{t(dict.her.thingsCount, { n: totalFacts })}</b> uit jouw reels
      </div>

      {learned !== null && (
        <p className="rounded-xl border border-terracotta/30 bg-terracotta/10 p-3 text-[13px] font-semibold text-terracotta-light">
          {learned > 0 ? t(dict.inspiration.learned, { n: learned }) : dict.inspiration.saved}
        </p>
      )}

      {/* Feed */}
      {items.length === 0 ? (
        <p className="px-0.5 text-[13px] text-faint">{dict.inspiration.feedEmpty}</p>
      ) : (
        <div className="columns-2 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => toFact(item)}
              className="mb-3 block w-full break-inside-avoid overflow-hidden rounded-[16px] border border-hair text-left"
            >
              {item.media_thumbnail_url ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.media_thumbnail_url} alt="" className="w-full" />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg/90 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 bottom-2.5">
                    <p className="text-[12.5px] font-extrabold leading-tight text-white">
                      {item.place_name ?? item.caption_text ?? "Idee"}
                    </p>
                    <span className="mt-1.5 inline-block rounded-md bg-terracotta/90 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#1b0d05]">
                      + {CAT_LABEL[item.category]}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="bg-surf p-3.5">
                  <span className="inline-block rounded-md bg-terracotta/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-terracotta-light">
                    + {CAT_LABEL[item.category]}
                  </span>
                  <p className="mt-2 text-[13.5px] font-bold">
                    {item.place_name ?? item.caption_text ?? item.source_url}
                  </p>
                  {item.place_city && <p className="text-xs text-mut">{item.place_city}</p>}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Preview / confirm sheet */}
      {preview && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setPreview(null)}>
          <div
            className="w-full max-w-app animate-fade-up rounded-3xl border border-hair bg-surf p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-extrabold">{dict.inspiration.previewTitle}</h2>
            {error && <p className="mt-1 text-[13px] text-terracotta-light">{error}</p>}
            {preview.media_thumbnail_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.media_thumbnail_url} alt="" className="mt-3 h-40 w-full rounded-2xl object-cover" />
            )}
            <div className="mt-3 space-y-3">
              <Edit label="Naam" value={preview.place_name ?? ""} onChange={(v) => setPreview({ ...preview, place_name: v })} />
              <Edit label="Stad" value={preview.place_city ?? ""} onChange={(v) => setPreview({ ...preview, place_city: v })} />
              <div>
                <label className="d-label">Categorie</label>
                <select
                  className="d-field"
                  value={preview.category}
                  onChange={(e) => setPreview({ ...preview, category: e.target.value as InspirationCategory })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-surf">
                      {CAT_LABEL[c]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex gap-3">
              <button className="d-btn-ghost flex-1 py-3" onClick={() => setPreview(null)}>
                {dict.common.cancel}
              </button>
              <button className="d-btn-primary flex-1 py-3" onClick={() => savePreview(preview)}>
                {dict.inspiration.saveItem}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Edit({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="d-label">{label}</label>
      <input className="d-field" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
