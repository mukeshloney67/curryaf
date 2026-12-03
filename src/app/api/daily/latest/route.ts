import { handle, requireStudent } from "@/server/http";
import { studentStandings } from "@/server/services/league";
import { activeDays, streaks } from "@/server/services/progress";
import { latestDaily } from "@/server/services/quiz";
import { istDay } from "@/server/time";

export const dynamic = "force-dynamic";

/** The results page: the latest daily drop, plus streak and where the student stands in their district. */
export const GET = handle(async () => {
  const s = await requireStudent();
  const [drop, days, district] = await Promise.all([latestDaily(s), activeDays(s.user.id), studentStandings(s.profile.district, s.user.id)]);
  const meIdx = district.rows.findIndex((r) => r.me);
  const around = meIdx < 0 ? [] : district.rows.slice(Math.max(0, meIdx - 2), Math.max(0, meIdx - 2) + 5);
  return { today: istDay(), drop, streak: streaks(days), districtRank: district.rows[meIdx] ?? null, around, district: s.profile.district };
});
