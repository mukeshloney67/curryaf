import { handle, requireStudent } from "@/server/http";
import { bookmarkIds, listBookmarks } from "@/server/services/content";

export const dynamic = "force-dynamic";

/** ?ids=1 returns just the ids, for the save buttons. */
export const GET = handle(async (req) => {
  const s = await requireStudent();
  if (new URL(req.url).searchParams.get("ids")) return { ids: await bookmarkIds(s) };
  return { saved: await listBookmarks(s) };
});
