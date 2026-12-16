import { clientIp, getViewer, handle, limit, readJson } from "@/server/http";
import { eventInput, track } from "@/server/learn/analytics";

/** Analytics from the browser: page views and key actions. */
export const POST = handle(async (req) => {
  await limit(`events:${clientIp(req)}`, 240, 600);
  return track(await getViewer(), await readJson(req, eventInput));
});
