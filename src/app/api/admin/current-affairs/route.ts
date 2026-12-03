import { z } from "zod";
import { handle, readJson, readQuery, requireAdmin } from "@/server/http";
import { addStory, caDay, CA_CATEGORIES, storyInput } from "@/server/services/admin-content";
import { istDay } from "@/server/time";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  await requireAdmin();
  const { day } = readQuery(req, z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }));
  return { ...(await caDay(day ?? istDay())), categories: CA_CATEGORIES };
});

export const POST = handle(async (req) => addStory(await requireAdmin(), await readJson(req, storyInput)));
