/**
 * What each API route sends back, taken straight from the server code so the two can't drift.
 * Type-only imports: nothing from the server ends up in the browser bundle.
 */
import type { me } from "@/server/services/profile";
import type { dashboard, stats } from "@/server/services/progress";
import type { QuizView as QuizViewType, latestDaily, getQuiz, answer, power, stop } from "@/server/services/quiz";
import type { listMocks, liveMock, report as mockReport, startMock, pyq, pyqPaper, pyqSearch } from "@/server/services/mocks";
import type { districtStandings, studentStandings } from "@/server/services/league";
import type { listBookmarks, currentAffairsFor, caMonth } from "@/server/services/content";
import type { builder, getWeakSpot, submitWeakSpot } from "@/server/services/weakspot";
import type { createOrder, payments } from "@/server/services/billing";
import type { overview, reviewQueue, listQuestions, toAdmin, similar } from "@/server/services/admin";
import type { getImport, listImports, createImport } from "@/server/services/imports";
import type { aiPanel, caDay, listAdminMocks, listMessages, listExams } from "@/server/services/admin-content";
import type { prices } from "@/server/plans";

type R<F extends (...a: never[]) => unknown> = Awaited<ReturnType<F>>;

export type Me = R<typeof me>;
export type SignedInMe = Extract<Me, { signedIn: true }>;
export type Dashboard = R<typeof dashboard> & { mistakes: number };
export type Stats = R<typeof stats>;
export type QuizView = QuizViewType;
export type QuizState = R<typeof getQuiz>;
export type AnswerResult = R<typeof answer>;
export type PowerResult = R<typeof power>;
export type StopResult = R<typeof stop>;
export type LatestDaily = { today: string; drop: R<typeof latestDaily>; streak: R<typeof dashboard>["streak"]; districtRank: R<typeof studentStandings>["rows"][number] | null; around: R<typeof studentStandings>["rows"]; district: string };
export type MocksList = R<typeof listMocks>;
export type LiveMock = R<typeof liveMock>;
export type Hall = R<typeof startMock>;
export type MockReport = R<typeof mockReport>;
export type PyqData = R<typeof pyq>;
export type PyqPaper = R<typeof pyqPaper>;
export type PyqSearch = R<typeof pyqSearch>;
export type DistrictRow = R<typeof districtStandings>["rows"][number];
export type StudentRow = R<typeof studentStandings>["rows"][number];
export type League = {
  view: "districts" | "students"; signedIn: boolean; district: string | null;
  season: R<typeof districtStandings>["season"]; total?: number;
  rows: (DistrictRow | StudentRow)[];
};
export type SavedQuestion = R<typeof listBookmarks>[number];
export type CurrentAffairs = R<typeof currentAffairsFor>;
export type CAMonth = R<typeof caMonth>;
export type WeakBuilder = R<typeof builder>;
export type WeakSpot = R<typeof getWeakSpot>;
export type WeakReport = R<typeof submitWeakSpot>;
export type Order = R<typeof createOrder>;
export type Payment = R<typeof payments>[number];
export type Prices = ReturnType<typeof prices>;
export type PublicInfo = {
  counts: { students: number; activeToday: number };
  exams: string[];
  prices: Prices;
  payments: boolean;
  freeLimits: { practiceSetsPerDay: number; fullMocksPerMonth: number; mistakesDays: number };
  packDays: number;
  ai: { on: boolean; free: number; pro: number };
  auth: { phoneEnabled: boolean; phoneDev: boolean; googleEnabled: boolean };
};

export type AdminOverview = R<typeof overview>;
export type ReviewQueue = R<typeof reviewQueue>;
export type ReviewItem = ReviewQueue["reports"][number] | ReviewQueue["held"][number];
export type QuestionPage = R<typeof listQuestions>;
export type AdminQuestion = ReturnType<typeof toAdmin>;
export type Similar = R<typeof similar>;
export type ImportDetail = R<typeof getImport>;
export type ImportCard = ImportDetail["cards"][number];
export type ImportSummary = R<typeof listImports>[number];
export type NewImport = R<typeof createImport>;
export type AIPanel = R<typeof aiPanel>;
export type CADay = R<typeof caDay>;
export type AdminMock = R<typeof listAdminMocks>[number];
export type Messages = R<typeof listMessages>;
export type ExamRow = R<typeof listExams>[number];
