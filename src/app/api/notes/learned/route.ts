import { z } from "zod";
import { getViewer, handle, readJson, requireUser } from "@/server/http";
import { hrefSchema, learnedHrefs, setLearned } from "@/server/services/content";

export const dynamic = "force-dynamic";

/** Signed out, nothing is learned yet. */
export const GET = handle(async () => {
  const v = await getViewer();
  return { hrefs: v ? await learnedHrefs(v) : [] };
});

export const PUT = handle(async (req) => {
  const { href, on } = await readJson(req, z.object({ href: hrefSchema, on: z.boolean() }));
  return setLearned(await requireUser(), href, on);
});
