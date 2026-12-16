import { handle } from "@/server/http";
import { contentBundle } from "@/server/learn/content";

/** The published content library. Public, and the same for everyone. */
export const GET = handle(async () => {
  const b = await contentBundle();
  return new Response(JSON.stringify(b), { headers: { "content-type": "application/json", "cache-control": "private, max-age=60" } });
});
