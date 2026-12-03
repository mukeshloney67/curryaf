import { z } from "zod";
import { handle, readQuery, requireStudent } from "@/server/http";
import { caMonth } from "@/server/services/content";

export const dynamic = "force-dynamic";

/** A month of current affairs for the printable PDF. Pro only. */
export const GET = handle(async (req) => {
  const { m } = readQuery(req, z.object({ m: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use a month like 2026-12.").optional() }));
  return caMonth(await requireStudent(), m);
});
