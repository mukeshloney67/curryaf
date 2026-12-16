/**
 * What each API route sends back, taken straight from the server code so the two can't drift.
 * Type-only imports: nothing from the server ends up in the browser bundle.
 */
import type { me } from "@/server/learn/account";
import type { savedList } from "@/server/learn/account";
import type { accentPage, homePage, practicePage, progressPage } from "@/server/learn/pages";
import type { completeLesson, lessonDetail } from "@/server/learn/lessons";
import type { daily, completeTask } from "@/server/learn/daily";
import type { revision, grade } from "@/server/learn/review";
import type { leagueView } from "@/server/learn/league";
import type { listNotifications } from "@/server/learn/notify";
import type { startConversation, takeTurn, finishConversation } from "@/server/learn/conversation";
import type { practiceSession, recordSpeech } from "@/server/learn/activity";
import type { Feedback } from "@/server/learn/feedback";
import type { createOrder, payments } from "@/server/services/billing";
import type { FREE_LIMITS, prices } from "@/server/plans";
import type { Bundle } from "@/server/learn/content";

type R<F extends (...a: never[]) => unknown> = Awaited<ReturnType<F>>;

export type Me = R<typeof me>;
export type SignedInMe = Extract<Me, { signedIn: true }>;
export type LearnerInfo = NonNullable<SignedInMe["learner"]>;
export type Glance = NonNullable<SignedInMe["glance"]>;
export type Plan = SignedInMe["plan"];
export type Home = R<typeof homePage>;
export type AccentPageData = R<typeof accentPage>;
export type ProgressData = R<typeof progressPage>;
export type PracticeData = R<typeof practicePage>;
export type LessonData = R<typeof lessonDetail>;
export type LessonResult = R<typeof completeLesson>;
export type DailyData = R<typeof daily>;
export type TaskResult = R<typeof completeTask>;
export type RevisionData = R<typeof revision>;
export type RevisionCard = RevisionData["due"][number];
export type GradeResult = R<typeof grade>;
export type LeagueData = R<typeof leagueView>;
export type NotificationItem = R<typeof listNotifications>[number];
export type Chat = R<typeof startConversation>;
export type ChatTurn = R<typeof takeTurn>;
export type ChatEnd = R<typeof finishConversation>;
export type PracticeResult = R<typeof practiceSession>;
export type SpeechResult = R<typeof recordSpeech>;
export type SavedEntry = R<typeof savedList>[number];
export type FreeTalkFeedback = Feedback;
export type Order = R<typeof createOrder>;
export type Payment = R<typeof payments>[number];
export type Content = Bundle;
export type PublicInfo = { prices: ReturnType<typeof prices>; payments: boolean; freeLimits: typeof FREE_LIMITS; auth: SignedInMe["auth"]; ai: boolean };
