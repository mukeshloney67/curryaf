import { z } from "zod";
import { handle, readJson, requireLearner } from "@/server/http";
import { grade, revision } from "@/server/learn/review";

export const dynamic = "force-dynamic";
export const GET = handle(async () => revision(await requireLearner()));

/** One revision card answered. */
export const POST = handle(async (req) => {
  const { item, right } = await readJson(req, z.object({ item: z.string().min(1).max(80), right: z.boolean() }));
  return grade(await requireLearner(), item, right);
});
