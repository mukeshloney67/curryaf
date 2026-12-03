import { NextResponse } from "next/server";
import { handle, requireAdmin } from "@/server/http";
import { importFile } from "@/server/services/imports";
import { readStored } from "@/server/storage";
type Ctx = { params: Promise<{ id: string }> };

/** Opens the uploaded paper (or `?which=key`) so the admin can check cards against it. */
export const GET = handle(async (req, { params }: Ctx) => {
  await requireAdmin();
  const which = new URL(req.url).searchParams.get("which") === "key" ? "key" : "paper";
  const { path, link } = await importFile((await params).id, which);
  if (link) return NextResponse.redirect(link, 302);
  const body = await readStored(path);
  return new Response(new Uint8Array(body), {
    headers: { "content-type": "application/pdf", "content-disposition": "inline", "cache-control": "private, no-store" },
  });
});
