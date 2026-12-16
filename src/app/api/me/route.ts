import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { getViewer, handle, readJson, requireUser } from "@/server/http";
import { deleteAccount, learnerPatch, me, updateLearner } from "@/server/learn/account";

export const dynamic = "force-dynamic";

/** Who is signed in, their learner profile, plan and sign-in options. Works signed out too. */
export const GET = handle(async () => me(await getViewer()));

export const PATCH = handle(async (req) => {
  const v = await requireUser();
  await updateLearner(v, await readJson(req, learnerPatch));
  return me(await getViewer());
});

export const DELETE = handle(async () => {
  const v = await requireUser();
  // Sign out first, so the session cookie is cleared along with the account.
  await auth.api.signOut({ headers: await headers() }).catch(() => undefined);
  await deleteAccount(v);
  return { deleted: true };
});
