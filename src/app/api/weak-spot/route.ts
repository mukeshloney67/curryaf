import { handle, limit, readJson, requireStudent } from "@/server/http";
import { builder, startWeakSpot, weakInput } from "@/server/services/weakspot";

export const dynamic = "force-dynamic";
/** Writing and checking up to 60 fresh questions takes a while. */
export const maxDuration = 300;

export const GET = handle(async () => builder(await requireStudent()));

export const POST = handle(async (req) => {
  const s = await requireStudent();
  await limit(`weakspot:${s.user.id}`, 20, 3600);
  return startWeakSpot(s, await readJson(req, weakInput));
});
