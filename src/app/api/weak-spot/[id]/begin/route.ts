import { handle, requireStudent } from "@/server/http";
import { beginWeakSpot } from "@/server/services/weakspot";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Starts the clock on a cooked weak spot mock and hands over its questions. */
export const POST = handle(async (_req, { params }: Ctx) => beginWeakSpot(await requireStudent(), (await params).id));
