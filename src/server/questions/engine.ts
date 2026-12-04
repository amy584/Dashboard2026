/**
 * "Mevrouw vraagt" — Attent asks the man questions in his partner's voice and
 * his answers build her cheat sheet (§questions). Replaces passive reel
 * ingestion with an active, charming loop that also lifts the "how well do you
 * know her" signal behind the score.
 *
 * Questions are chosen for the cheat-sheet categories he hasn't filled yet, so
 * every answer teaches Attent something new.
 */

import type { FactCategory } from "@/lib/supabase/types";

export type Question = {
  category: FactCategory;
  /** Phrased in her voice, warm and lightly cheeky (brand §1). */
  prompt: (name: string) => string;
  placeholder: string;
};

// Ordered by how useful the answer is for suggestions.
const BANK: Question[] = [
  {
    category: "flowers",
    prompt: (n) => `Weet je nog welke bloemen ${n} echt blij maken?`,
    placeholder: "Bijv. pioenrozen, ranonkels…",
  },
  {
    category: "love_language",
    prompt: (n) => `Hoe voelt ${n} zich het meest gewaardeerd — tijd, woorden, cadeaus of aandacht?`,
    placeholder: "Bijv. quality time",
  },
  {
    category: "food",
    prompt: (n) => `Wat is ${n}'s favoriete keuken of restaurant?`,
    placeholder: "Bijv. Italiaans, oesters…",
  },
  {
    category: "dislike",
    prompt: (n) => `Waar heeft ${n} juist een hekel aan? (dan stel ik dat nooit voor)`,
    placeholder: "Bijv. verrassingsfeestjes",
  },
  {
    category: "drink",
    prompt: (n) => `Wat drinkt ${n} het liefst — koffie, wijn, iets anders?`,
    placeholder: "Bijv. natuurwijn, cappuccino…",
  },
  {
    category: "wishlist",
    prompt: (n) => `Staat er iets op ${n}'s verlanglijstje dat jij weet?`,
    placeholder: "Bijv. een gouden ketting",
  },
  {
    category: "sizes",
    prompt: (n) => `Welke maten heeft ${n}? (kleding, schoen, ring)`,
    placeholder: "Bijv. schoen 39, ring 54",
  },
  {
    category: "misc",
    prompt: (n) => `Wat is een moment dat ${n} nooit is vergeten?`,
    placeholder: "Bijv. jullie eerste reis samen",
  },
];

export type OpenQuestion = { category: FactCategory; prompt: string; placeholder: string };

/** The open questions (categories without a fact yet), in priority order. */
export function pickOpenQuestions(
  answeredCategories: Set<string>,
  name: string,
): OpenQuestion[] {
  return BANK.filter((q) => !answeredCategories.has(q.category)).map((q) => ({
    category: q.category,
    prompt: q.prompt(name),
    placeholder: q.placeholder,
  }));
}

export type QuestionsResult = { partnerId: string | null; name: string; open: OpenQuestion[] };

/** Read which categories are filled and return the open questions. Never throws. */
export async function getOpenQuestions(
  partnerId: string | null,
  name: string | null,
): Promise<QuestionsResult> {
  const her = name ?? "haar";
  if (!partnerId) return { partnerId, name: her, open: pickOpenQuestions(new Set(), her) };
  try {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data } = await supabase
      .from("partner_facts")
      .select("category")
      .eq("partner_id", partnerId);
    const answered = new Set((data ?? []).map((f) => f.category as string));
    return { partnerId, name: her, open: pickOpenQuestions(answered, her) };
  } catch {
    return { partnerId, name: her, open: pickOpenQuestions(new Set(), her) };
  }
}
