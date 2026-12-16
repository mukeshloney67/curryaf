import { handle, requireLearner } from "@/server/http";
import { lessonDetail } from "@/server/learn/lessons";

export const dynamic = "force-dynamic";
export const GET = handle(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => lessonDetail(await requireLearner(), (await params).id));
