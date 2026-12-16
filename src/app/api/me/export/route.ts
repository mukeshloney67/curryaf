import { handle, limit, requireUser } from "@/server/http";
import { exportData } from "@/server/learn/account";

export const GET = handle(async () => {
  const v = await requireUser();
  await limit(`export:${v.user.id}`, 5, 3600);
  const data = await exportData(v);
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="curryaf-data.json"' },
  });
});
