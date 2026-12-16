import { z } from "zod";
import { clientIp, getViewer, handle, limit, readJson } from "@/server/http";
import { db } from "@/server/db";
import { contactMessages } from "@/server/db/schema";

const contactInput = z.object({
  name: z.string().trim().min(1).max(80),
  contact: z.string().trim().min(5, "Leave an email or phone number so we can reply.").max(120),
  topic: z.string().trim().min(1).max(60),
  message: z.string().trim().min(10, "Tell us a bit more (10 characters at least).").max(4000),
});

export const POST = handle(async (req) => {
  await limit(`contact:${clientIp(req)}`, 5, 3600);
  const v = await getViewer();
  const input = await readJson(req, contactInput);
  await db.insert(contactMessages).values({ ...input, userId: v?.user.id ?? null });
  return { sent: true };
});
