import { handle, readJson, requireAdmin } from "@/server/http";
import { linesInput, setOneLiners } from "@/server/services/admin-content";

/** Replaces one day's one-liners. */
export const PUT = handle(async (req) => setOneLiners(await requireAdmin(), await readJson(req, linesInput)));
