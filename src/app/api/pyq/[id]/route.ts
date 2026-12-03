import { getViewer, handle, type Student } from "@/server/http";
import { pyqPaper } from "@/server/services/mocks";

type Ctx = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

/** One past paper with answers and explanations. Pro papers need Pro or that exam's pack. */
export const GET = handle(async (_req, { params }: Ctx) => {
  const v = await getViewer();
  return pyqPaper(v?.profile ? (v as Student) : null, (await params).id);
});
