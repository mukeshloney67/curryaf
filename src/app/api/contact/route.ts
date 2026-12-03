import { clientIp, getViewer, handle, limit, readJson } from "@/server/http";
import { contact, contactInput } from "@/server/services/content";

export const POST = handle(async (req) => {
  await limit(`contact:${clientIp(req)}`, 5, 3600);
  return contact(await getViewer(), await readJson(req, contactInput));
});
