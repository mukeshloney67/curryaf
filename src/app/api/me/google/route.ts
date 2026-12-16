import { handle, requireUser } from "@/server/http";
import { unlinkGoogle } from "@/server/learn/account";

export const DELETE = handle(async () => unlinkGoogle(await requireUser()));
