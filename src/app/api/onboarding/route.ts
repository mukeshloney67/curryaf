import { getViewer, handle, readJson, requireUser } from "@/server/http";
import { me, onboard, onboardingInput } from "@/server/learn/account";
import { trackServer } from "@/server/learn/analytics";

export const POST = handle(async (req) => {
  const v = await requireUser();
  const out = await onboard(v, await readJson(req, onboardingInput));
  if (out.created) await trackServer(v.user.id, "onboarding_done");
  return me(await getViewer());
});
