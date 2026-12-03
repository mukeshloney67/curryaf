import { auth } from "@/server/auth";
import { getViewer, handle, readJson, requireUser } from "@/server/http";
import { deleteAccount, me, profilePatch, updateProfile } from "@/server/services/profile";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

/** Who is signed in, their profile, plan and sign-in options. Works signed out too. */
export const GET = handle(async () => me(await getViewer()));

export const PATCH = handle(async (req) => {
  const v = await requireUser();
  await updateProfile(v, await readJson(req, profilePatch));
  return me(await getViewer());
});

export const DELETE = handle(async () => {
  const v = await requireUser();
  // Sign out first, so the session cookie is cleared along with the account.
  await auth.api.signOut({ headers: await headers() }).catch(() => undefined);
  await deleteAccount(v);
  return { deleted: true };
});
