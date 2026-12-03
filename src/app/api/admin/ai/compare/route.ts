import { handle, readJson, requireAdmin } from "@/server/http";
import { compareInput, compareModels } from "@/server/services/admin-content";

export const maxDuration = 300;

export const POST = handle(async (req) => compareModels(await requireAdmin(), await readJson(req, compareInput)));
