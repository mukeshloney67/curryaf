/**
 * Plain-language summaries for the legal pages.
 * The full wording is a placeholder: it must be written or reviewed by a lawyer before launch
 * (including DPDP Act 2023 and payment-provider requirements).
 */

export type LegalDoc = {
  id: "privacy" | "terms" | "refunds";
  label: string;
  color: string;
  title: string;
  tldr: string[];
  sections: { h: string; p: string }[];
};

export const LEGAL_DOCS: LegalDoc[] = [
  {
    id: "privacy",
    label: "privacy",
    color: "#D4FF3F",
    title: "Privacy policy",
    tldr: ["We collect only what the app needs to work.", "We never sell your data.", "You can download or delete everything, anytime.", "Payments are handled by the payment provider, not us."],
    sections: [
      { h: "What we collect", p: "Your phone number or Google account, first name, district, target exam, and your quiz activity (answers, scores, streaks). [Full list to be confirmed.]" },
      { h: "Why we collect it", p: "To run your account, show your stats, rank your district in the league, and send reminders you switched on. [Full purposes to be confirmed.]" },
      { h: "Who we share it with", p: "Only service providers we need: [hosting provider], [SMS/OTP provider] and [payment provider]. Your league name and district are visible to other students." },
      { h: "Your rights", p: "You can access, correct, download or delete your data from Profile › Account, or by writing to [grievance contact]. [Rights under the DPDP Act, 2023 to be confirmed by a lawyer.]" },
      { h: "How long we keep it", p: "[Retention period]. When you delete your account, your data is removed within [N] days, except what the law requires us to keep." },
    ],
  },
  {
    id: "terms",
    label: "terms",
    color: "#FF8AD1",
    title: "Terms of use",
    tldr: ["Practise fair: no bots, no shared accounts.", "We check facts carefully, but always confirm exam details on the official JKSSB site.", "CurryAF is independent, not linked to JKSSB.", "Break the rules and we can pause your account."],
    sections: [
      { h: "Using CurryAF", p: "You need to be [minimum age] or older, or have a parent's permission. One account per person. [Full eligibility to be confirmed.]" },
      { h: "Fair play in the league", p: "No bots, scripts or shared accounts. Aura earned unfairly can be removed and the account suspended from the league." },
      { h: "Content and accuracy", p: "Questions are written and fact-checked by our team, but mistakes can happen. Report them and we fix them. Official notifications from JKSSB always take priority." },
      { h: "Not affiliated with JKSSB", p: "CurryAF is an independent practice platform. We are not part of, or endorsed by, the Jammu and Kashmir Services Selection Board." },
      { h: "Subscriptions", p: "Pro renews [monthly/yearly] until you cancel. Cancelling stops the next renewal. [Billing terms to be confirmed.]" },
    ],
  },
  {
    id: "refunds",
    label: "refunds",
    color: "#7CF0FF",
    title: "Refund policy",
    tldr: ["Changed your mind? Ask within [N] days.", "Refunds go back to the original payment method.", "Processing takes [N] working days.", "Exam packs used for a mock may not be refundable."],
    sections: [
      { h: "When you can get a refund", p: "Within [N] days of payment for Pro, if [conditions]. [Exact window and conditions to be decided.]" },
      { h: "How to ask", p: "Go to Profile › Plan & payments, or write to [support email] with your registered phone number and payment ID." },
      { h: "How long it takes", p: "Approved refunds are sent back to your UPI, card or bank account within [N] working days." },
      { h: "Exam packs", p: "[Whether exam packs are refundable after a mock has been started.]" },
    ],
  },
];
