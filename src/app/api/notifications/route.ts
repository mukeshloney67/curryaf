import { handle, requireUser } from "@/server/http";
import { listNotifications, markAllRead } from "@/server/learn/notify";

export const dynamic = "force-dynamic";
export const GET = handle(async () => ({ notifications: await listNotifications((await requireUser()).user.id) }));

/** Marks everything as read. */
export const POST = handle(async () => markAllRead((await requireUser()).user.id));
