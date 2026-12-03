import { z } from "zod";
import { handle, readQuery, requireAdmin } from "@/server/http";
import { putLocal } from "@/server/storage";

/** Development only: stands in for Supabase's signed upload URL. */
export const PUT = handle(async (req) => {
  await requireAdmin();
  const { path } = readQuery(req, z.object({ path: z.string().min(1).max(300) }));
  await putLocal(path, await req.arrayBuffer());
  return { saved: true };
});
