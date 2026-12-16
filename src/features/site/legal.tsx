import { Icon } from "@/design/icons";
import { PublicShell } from "./PublicPage";
import { KineticText } from "@/design/kinetic";

/**
 * Legal page templates for the redesign. The wording is a starting structure only: square-bracketed
 * placeholders must be filled in and the text reviewed by a qualified lawyer before launch.
 */
type Section = { id: string; title: string; body: string[] };
type Doc = { title: string; intro: string; sections: Section[] };

export const LEGAL: Record<"privacy" | "terms" | "refunds", Doc> = {
  privacy: {
    title: "Privacy Policy",
    intro: "This policy explains what information CurryAF collects, why, and the choices you have.",
    sections: [
      { id: "who", title: "Who we are", body: ["CurryAF is operated by [Company legal name], [registered address]. You can contact us about privacy at [privacy contact email]."] },
      { id: "collect", title: "What we collect", body: ["Account details: your name, email address and password (stored as a secure hash), your phone number if you sign in with one, or the details shared by Google if you sign in with it.", "Learning data: the accents you study, lessons completed, scores, saved words, streaks and settings.", "Speech: when you speak in an exercise, your browser turns it into text (some browsers use their maker's speech service to do this). We store that text and your score, not the audio.", "Device and usage data: browser type, approximate location from your IP address, and how you use the app, to keep it working and improve it."] },
      { id: "use", title: "How we use it", body: ["To run your account and save your progress.", "To give feedback on your speaking and personalise your lessons and revision.", "To send reminders and updates you've opted into. You can turn these off in Settings.", "To keep the service secure and fix problems."] },
      { id: "voice", title: "Speech and AI feedback", body: ["Audio never reaches our servers: speech recognition runs in your browser. The transcript is stored with your score so your progress and revision work. If AI feedback is switched on, the transcript and conversation text are sent to our AI provider [name the provider and region] to write feedback; it isn't used to identify you.", "Deleting your account deletes your transcripts and scores."] },
      { id: "share", title: "Who we share it with", body: ["We don't sell your personal data. We share it only with service providers who help us run CurryAF, such as hosting, email and payment providers, under contracts that protect it. [List categories or named providers.]"] },
      { id: "rights", title: "Your choices and rights", body: ["You can access, correct, export or delete your data from your account, or by contacting us. Depending on where you live, you may have additional rights under [applicable data protection law]."] },
      { id: "kids", title: "Children", body: ["CurryAF is intended for people aged [minimum age] and over. [Describe parental consent arrangements if younger users are allowed.]"] },
      { id: "changes", title: "Changes to this policy", body: ["If we make significant changes we'll tell you in the app or by email before they take effect."] },
    ],
  },
  terms: {
    title: "Terms of Service",
    intro: "These terms are the agreement between you and CurryAF when you use the app and website.",
    sections: [
      { id: "accept", title: "Using CurryAF", body: ["By creating an account or using CurryAF you agree to these terms. If you don't agree, please don't use the service.", "You need to be at least [minimum age] years old, or have permission from a parent or guardian."] },
      { id: "account", title: "Your account", body: ["Keep your login details safe and let us know at [support email] if you think someone else has access. You're responsible for activity on your account."] },
      { id: "plus", title: "CurryAF Plus", body: ["Plus is paid for once, in advance, for 30 days or a year. It does not renew automatically. Buying again before it ends adds the new time on.", "Payments are processed by Razorpay. We never see or store your card details."] },
      { id: "content", title: "Our content", body: ["Lessons, audio, illustrations and the CurryAF name and logo belong to [Company legal name] or its licensors. You may use them for your own learning, not to copy or resell."] },
      { id: "yours", title: "Your content", body: ["You own your recordings and anything you write. You give us permission to process them to provide the service, as described in the Privacy Policy."] },
      { id: "conduct", title: "Fair use", body: ["Don't misuse the service: no attempts to break or overload it, no harassment of other learners, and no use of leagues or features to spread spam or harmful content."] },
      { id: "liability", title: "Liability", body: ["[Limitation of liability wording appropriate to the governing jurisdiction.]"] },
      { id: "law", title: "Governing law", body: ["These terms are governed by the laws of [jurisdiction]. Disputes will be handled by the courts of [location]."] },
    ],
  },
  refunds: {
    title: "Refund Policy",
    intro: "How refunds work for CurryAF Plus.",
    sections: [
      { id: "renewal", title: "No automatic renewal", body: ["Plus is a one-off purchase for 30 days or a year. Nothing renews by itself, so there's nothing to cancel: when it ends you're back on the free plan with all your progress."] },
      { id: "refunds", title: "Refunds", body: ["[State the refund window, for example within N days of a charge, and any conditions.]", "To request a refund, contact [support email] with the email on your account and the date of the charge."] },
      { id: "processing", title: "How refunds are paid", body: ["Approved refunds go back to the original payment method within [N] working days, depending on your bank or payment provider."] },
      { id: "contact", title: "Questions", body: ["Contact [support email] and we'll help."] },
    ],
  },
};

export function LegalPage({ doc }: { doc: keyof typeof LEGAL }) {
  const d = LEGAL[doc];
  return (
    <PublicShell>
      <div className="shell-wide grid grid-cols-1 gap-10 py-14 sm:py-20 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
          <p className="mb-3 text-sm font-semibold text-mute">On this page</p>
          <ol className="flex flex-col gap-1">
            {d.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-flex min-h-9 items-center text-[15px] font-medium text-night/75 hover:text-night hover:underline hover:underline-offset-4">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="max-w-[72ch]">
          <div className="mb-8 flex items-start gap-3 rounded-2xl bg-warn-tint p-4 text-[15px] leading-snug text-[#7a4900]">
            <Icon name="info" size={20} className="mt-px shrink-0" />
            <p>
              <span className="font-semibold">Template for review.</span> Text in [square brackets] is a placeholder. This page must be completed and checked by a qualified lawyer before launch.
            </p>
          </div>
          <KineticText as="h1" trigger="mount" text={d.title} className="display text-[clamp(40px,6vw,80px)]" />
          <p className="mt-3 text-sm text-mute">Last updated: [date]</p>
          <p className="mt-6 text-[18px] leading-relaxed text-night/80">{d.intro}</p>
          {d.sections.map((s) => (
            <section key={s.id} id={s.id} className="mt-10 scroll-mt-28">
              <h2 className="text-[24px] font-semibold tracking-[-0.01em]">{s.title}</h2>
              {s.body.map((p, i) => (
                <p key={i} className="mt-3 text-[17px] leading-[1.7] text-night/80">
                  {p.split(/(\[[^\]]+\])/g).map((part, j) =>
                    part.startsWith("[") ? (
                      <mark key={j} className="rounded bg-au-tint px-1 text-au-deep">
                        {part}
                      </mark>
                    ) : (
                      part
                    ),
                  )}
                </p>
              ))}
            </section>
          ))}
        </article>
      </div>
    </PublicShell>
  );
}
