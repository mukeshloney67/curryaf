import { handle, requireUser } from "@/server/http";
import { unlinkGoogle } from "@/server/services/profile";

export const dynamic = "force-dynamic";

/** Disconnects Google sign-in. Connecting goes through Better Auth's link flow in the browser. */
export const DELETE = handle(async () => unlinkGoogle(await requireUser()));
