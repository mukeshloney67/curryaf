import { getViewer, handle, readJson, requireUser } from "@/server/http";
import { completeSignup, me, profileInput } from "@/server/services/profile";

/** The last step of sign-up: name, avatar, district, exam and goal. */
export const POST = handle(async (req) => {
  const v = await requireUser();
  await completeSignup(v, await readJson(req, profileInput));
  return me(await getViewer());
});
