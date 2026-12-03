import { z } from "zod";
import { handle, readQuery } from "@/server/http";
import { currentAffairsFor } from "@/server/services/content";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  const { day } = readQuery(req, z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }));
  return currentAffairsFor(day);
});
