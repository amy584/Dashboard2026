import { getCurrentUser, getPartner } from "@/server/db";
import { getOpenQuestions } from "@/server/questions/engine";
import { MrsAsks } from "@/components/MrsAsks";

export const dynamic = "force-dynamic";

/** "Mevrouw vraagt" (§questions) — answer questions to build her cheat sheet. */
export default async function VragenPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const partner = await getPartner(user.id);
  const questions = await getOpenQuestions(partner?.id ?? null, partner?.name ?? null);

  return (
    <div className="animate-fade-up space-y-4 pb-4">
      <div>
        <h1 className="text-lg font-extrabold tracking-[-0.01em]">Vragen</h1>
        <p className="mt-1 text-[13px] text-mut">
          {questions.name} is benieuwd of je oplet. Elk antwoord onthoudt Attent — en je leert
          haar beter kennen.
        </p>
      </div>

      <MrsAsks partnerId={questions.partnerId} name={questions.name} questions={questions.open} />

      <p className="px-0.5 text-[12px] text-faint">
        Je antwoorden komen op haar cheat sheet te staan. Je kunt ze daar altijd aanpassen.
      </p>
    </div>
  );
}
