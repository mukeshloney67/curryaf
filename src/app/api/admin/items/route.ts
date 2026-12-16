import { handle, readJson, readQuery, requireAdmin } from "@/server/http";
import { createItem, itemInput, itemQuery, listItems } from "@/server/admin/content";

export const dynamic = "force-dynamic";
export const GET = handle(async (req) => {
  await requireAdmin();
  return listItems(readQuery(req, itemQuery));
});

export const POST = handle(async (req) => createItem(await requireAdmin(), await readJson(req, itemInput)));
