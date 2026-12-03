import { NextResponse } from "next/server";
import { handle, requireUser } from "@/server/http";
import { exportData } from "@/server/services/profile";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const data = await exportData(await requireUser());
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="curryaf-my-data.json"', "cache-control": "no-store" },
  });
});
