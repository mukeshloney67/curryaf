import { getViewer, handle, readQuery, type Student } from "@/server/http";
import { pyqSearch, pyqSearchQuery } from "@/server/services/mocks";

export const dynamic = "force-dynamic";

/** Searches every live past question by its wording. */
export const GET = handle(async (req) => {
  const { q } = readQuery(req, pyqSearchQuery);
  const v = await getViewer();
  return pyqSearch(v?.profile ? (v as Student) : null, q);
});
