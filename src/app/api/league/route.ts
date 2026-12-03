import { z } from "zod";
import { getViewer, handle, readQuery } from "@/server/http";
import { districtStandings, studentStandings } from "@/server/services/league";

export const dynamic = "force-dynamic";

/** District standings are public. The students view needs a district, so it needs a profile. */
export const GET = handle(async (req) => {
  const { view } = readQuery(req, z.object({ view: z.enum(["districts", "students"]).default("districts") }));
  const v = await getViewer();
  const district = v?.profile?.district ?? null;
  if (view === "students") {
    if (!v?.profile) return { view, signedIn: !!v, district: null, rows: [], season: (await districtStandings()).season };
    const s = await studentStandings(v.profile.district, v.user.id);
    return { view, signedIn: true, district, rows: s.rows, season: s.season, total: s.total };
  }
  const d = await districtStandings();
  return { view, signedIn: !!v, district, rows: d.rows, season: d.season };
});
