import { z } from "zod";
import { handle, readJson, requireAdmin } from "@/server/http";
import { similar } from "@/server/services/admin";

/** The closest question already in the bank, as the admin types. */
export const POST = handle(async (req) => {
  await requireAdmin();
  const { text, exclude } = await readJson(req, z.object({ text: z.string().max(600), exclude: z.string().max(40).optional() }));
  return { similar: await similar(text, exclude) };
});
