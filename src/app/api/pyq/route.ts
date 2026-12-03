import { z } from "zod";
import { getViewer, handle, readQuery, type Student } from "@/server/http";
import { pyq } from "@/server/services/mocks";

export const dynamic = "force-dynamic";

/** The past-paper library for one exam. Public; signed-in students also see their scores and unlocks. */
export const GET = handle(async (req) => {
  const { exam } = readQuery(req, z.object({ exam: z.string().trim().min(1).max(60) }));
  const v = await getViewer();
  return pyq(v?.profile ? (v as Student) : null, exam);
});
