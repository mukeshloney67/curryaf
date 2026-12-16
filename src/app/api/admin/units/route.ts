import { z } from "zod";
import { handle, readQuery, requireAdmin } from "@/server/http";
import { listUnits } from "@/server/admin/content";

export const dynamic = "force-dynamic";
export const GET = handle(async (req) => {
  await requireAdmin();
  const { accent } = readQuery(req, z.object({ accent: z.enum(["au", "uk", "us"]).default("uk") }));
  return { units: await listUnits(accent) };
});
