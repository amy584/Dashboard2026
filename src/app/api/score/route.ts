import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/db";
import { getScore } from "@/server/score/engine";

export const dynamic = "force-dynamic";

/** The current user's live Attent Score (for the reward moment + widgets). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const score = await getScore(user.id);
  return NextResponse.json(score);
}
