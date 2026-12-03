import { handle, requireStudent } from "@/server/http";
import { setBookmark } from "@/server/services/content";
type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle(async (_req, { params }: Ctx) => setBookmark(await requireStudent(), (await params).id, true));
export const DELETE = handle(async (_req, { params }: Ctx) => setBookmark(await requireStudent(), (await params).id, false));
