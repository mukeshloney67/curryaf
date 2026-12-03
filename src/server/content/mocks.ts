/**
 * How mock papers are put together from the question bank.
 * Used by the seed script, by the weekly Sunday live mock, and by the admin's "new mock" form.
 */

export type Area = "jk" | "static" | "ca" | "reasoning" | "english";
export type SectionPlan = { label: string; count: number; areas: Area[]; topicKeys?: string[] };
export type MockPlan = {
  id: string; title: string; exam: string; type: "full" | "sectional" | "pyq"; pro: boolean;
  minutes: number; sections: SectionPlan[];
};

/** The standard four-section paper: general awareness, J&K GK, reasoning, English. */
export const FULL_PATTERN: SectionPlan[] = [
  { label: "General Awareness", count: 10, areas: ["static", "ca"] },
  { label: "J&K GK", count: 10, areas: ["jk"] },
  { label: "Reasoning", count: 10, areas: ["reasoning"] },
  { label: "English", count: 10, areas: ["english"] },
];

const full = (id: string, title: string, exam: string, pro = false): MockPlan => ({ id, title, exam, type: "full", pro, minutes: 40, sections: FULL_PATTERN });

export const MOCK_PLANS: MockPlan[] = [
  full("patwari-full-01", "Patwari Full Mock 01", "Patwari"),
  full("patwari-full-02", "Patwari Full Mock 02", "Patwari"),
  full("naib-tehsildar-full-01", "Naib Tehsildar Full Mock 01", "Naib Tehsildar"),
  full("junior-assistant-full-01", "Junior Assistant Full Mock 01", "Junior Assistant", true),
  full("constable-full-01", "Constable Full Mock 01", "Constable"),
  full("supervisor-full-01", "Supervisor Full Mock 01", "Supervisor", true),
  { id: "jk-gk-sectional-01", title: "J&K GK Sectional 01", exam: "Any", type: "sectional", pro: false, minutes: 20, sections: [{ label: "J&K GK", count: 25, areas: ["jk"] }] },
  { id: "static-gk-sectional-01", title: "Static GK Sectional 01", exam: "Any", type: "sectional", pro: false, minutes: 15, sections: [{ label: "Static GK", count: 20, areas: ["static"] }] },
];

/** A shuffle that gives the same order for the same seed, so each mock has its own fixed paper. */
export function seededShuffle<T>(xs: T[], seed: number) {
  const a = [...xs];
  let s = (seed * 2654435761) % 4294967296 || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type BankRow = { id: string; area: Area; topicKey: string | null };

/**
 * Picks each section's questions from the live bank. Returns null when the bank can't fill
 * the paper, so a mock never goes out short. Sections never share a question.
 */
export function buildMockPaper(plan: MockPlan, bank: BankRow[], seed: number) {
  const used = new Set<string>();
  const ids: string[] = [];
  for (const s of plan.sections) {
    const pool = seededShuffle(
      bank.filter((q) => s.areas.includes(q.area) && (!s.topicKeys || (q.topicKey && s.topicKeys.includes(q.topicKey))) && !used.has(q.id)),
      seed + ids.length,
    ).slice(0, s.count);
    if (pool.length < s.count) return null;
    pool.forEach((q) => used.add(q.id));
    ids.push(...pool.map((q) => q.id));
  }
  const total = ids.length;
  const meta = plan.type === "full"
    ? `${total} Qs · ${plan.minutes} min · ${plan.sections.length} sections`
    : `${total} Qs · ${plan.minutes} min · ${plan.sections.map((s) => s.label).join(", ")} only`;
  return {
    id: plan.id, title: plan.title, exam: plan.exam, type: plan.type, pro: plan.pro, meta,
    durationSec: plan.minutes * 60,
    sections: plan.sections.map((s) => ({ label: s.label, count: s.count })),
    questionIds: ids,
  };
}
