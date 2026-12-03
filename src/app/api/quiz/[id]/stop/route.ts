import { handle, requireStudent } from "@/server/http";
import { stop } from "@/server/services/quiz";
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (_req, { params }: Ctx) => stop(await requireStudent(), (await params).id));
