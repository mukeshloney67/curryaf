/** What each admin API route sends back, taken from the server code. Type-only imports. */
import type { overview } from "@/server/admin/overview";
import type { getItem, getLesson, listItems, listUnits, draftLesson } from "@/server/admin/content";
import type { listLearners, listMessages, listOrders } from "@/server/admin/people";
import type { aiPage } from "@/server/admin/ai";

type R<F extends (...a: never[]) => unknown> = Awaited<ReturnType<F>>;

export type Overview = R<typeof overview>;
export type ItemList = R<typeof listItems>;
export type ItemRow = ItemList["items"][number];
export type ItemFull = R<typeof getItem>;
export type UnitWithLessons = R<typeof listUnits>[number];
export type LessonFull = R<typeof getLesson>;
export type Draft = R<typeof draftLesson>;
export type LearnerList = R<typeof listLearners>;
export type OrderList = R<typeof listOrders>;
export type MessageList = R<typeof listMessages>;
export type AIPage = R<typeof aiPage>;
