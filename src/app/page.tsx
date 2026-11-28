import Link from "next/link";
import TryQuestion from "@/components/TryQuestion";
import TryItLink from "@/components/TryItLink";
import { NavLinks } from "@/components/site";
import { ArrowCircle, Grain, Marquee, Sparkle } from "@/components/ui";
import { EXAMS } from "@/data/sample";

const JK_TOPIC_CHIPS: [label: string, topic: string][] = [
  ["History", "anc"], ["Geography", "geo"], ["Culture", "cul"], ["Polity after 2019", "pol"], ["Economy", "eco"], ["Personalities", "per"],
];
const EXAM_FILLS = ["#FFFFFF", "#0B0B0F", "#FF8AD1", "#FFFFFF", "#B9A6FF", "#0B0B0F", "#FFFFFF", "#FF6A2B"];

const STEPS = [
  { n: "01", title: <>Take the daily drop</>, body: "15 questions, 10 minutes, every morning. On your phone, between classes or on the bus." },
  { n: "02", title: <>Read the <span className="font-serif font-normal italic">why</span></>, body: "Every answer explains the fact behind it, so it sticks. Wrong ones come back for revision." },
  { n: "03", title: <>Climb your district</>, body: "Your XP counts for your district's weekly rank. Keep the streak, carry your district." },
];

function Podium({ heights }: { heights: [number, number, number] }) {
  const cols = [
    { rank: 2, name: "SRINAGAR", h: heights[0], bg: "bg-lime" },
    { rank: 1, name: "JAMMU", h: heights[1], bg: "bg-white" },
    { rank: 3, name: "ANANTNAG", h: heights[2], bg: "bg-white" },
  ];
  return (
    <div className="mt-auto flex h-[150px] items-end gap-2">
      {cols.map((c) => (
        <div key={c.name} className={`flex flex-1 flex-col items-center rounded-t-[14px] border-[3px] border-b-0 border-ink pt-2 text-ink ${c.bg}`} style={{ height: c.h }}>
          <span className="font-display text-[28px] leading-none font-extrabold">{c.rank}</span>
          <span className="text-[11px] font-extrabold">{c.name}</span>
        </div>
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="overflow-x-hidden bg-ink text-white">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-electric">
        <Grain id="grain-landing" />
        <div className="page-wrap relative">
          <nav aria-label="Main" className="nav-links flex flex-wrap items-center justify-between gap-4 py-6">
            <Link href="/" className="flex items-center gap-2 font-display text-[26px] font-extrabold tracking-[-0.02em]">
              <Sparkle size={26} fill="#D4FF3F" />
              curryaf
            </Link>
            <NavLinks />
            <div className="flex items-center gap-2.5">
              <Link href="/signup?mode=login" className="flex min-h-11 items-center px-3 text-[15px] font-bold">Log in</Link>
              <Link href="/signup" className="flex min-h-12 items-center rounded-full bg-ink px-[22px] font-display text-[17px] font-extrabold text-white shadow-[4px_4px_0_#D4FF3F]">start free</Link>
            </div>
          </nav>

          <div className="flex flex-wrap items-center gap-14 pt-10 pb-[130px]">
            <div className="flex min-w-0 flex-[1_1_560px] flex-col">
              <span className="mb-[18px] self-start rounded-full bg-ink px-3.5 py-2 text-xs font-extrabold tracking-[0.14em] text-lime">MADE IN J&amp;K · FOR JKSSB</span>
              <span className="font-serif text-[clamp(48px,6vw,92px)] leading-[0.95] italic">crack the</span>
              <h1 className="-ml-[0.04em] font-display text-[clamp(180px,24vw,360px)] leading-[0.76] font-extrabold tracking-[-0.08em] text-lime">GK</h1>
              <span className="mt-2.5 self-end font-serif text-[clamp(48px,6vw,92px)] leading-[0.95] italic">section, daily.</span>
              <p className="mt-7 max-w-[520px] text-[19px] leading-normal text-mist">
                Daily current affairs, static GK and J&amp;K GK quizzes built on the real JKSSB pattern. Ten minutes a day. Works on 2G.
              </p>
              <div className="mt-[30px] flex flex-wrap gap-3.5">
                <Link href="/signup" className="flex h-[66px] items-center gap-3.5 rounded-full border-[3px] border-ink bg-lime pr-[9px] pl-[26px] font-display text-[22px] font-extrabold text-ink shadow-hard-lg">
                  start for free
                  <ArrowCircle size={46} />
                </Link>
                <TryItLink className="flex h-[66px] items-center rounded-full border-2 border-white px-[22px] font-serif text-[26px] italic">or try a question →</TryItLink>
              </div>
            </div>
            <TryQuestion />
          </div>
        </div>
      </section>

      {/* ── Crossed marquees ── */}
      <div className="relative h-[190px] overflow-hidden bg-ink" aria-hidden="true">
        <div className="absolute top-[46px] -right-[5%] -left-[5%] -rotate-3 overflow-hidden border-y-[3px] border-ink bg-lime py-3.5 text-ink">
          <Marquee className="font-display text-[34px] font-extrabold" text="CURRENT AFFAIRS ✦ STATIC GK ✦ J&K GK ✦ PYQs ✦ MOCK TESTS ✦ DISTRICT LEAGUE ✦" />
        </div>
        <div className="absolute top-[78px] -right-[5%] -left-[5%] rotate-[2.5deg] overflow-hidden border-y-[3px] border-ink bg-pink py-3 text-ink">
          <Marquee direction="right" className="font-serif text-4xl italic" text="no boring PDFs · just daily practice · ten minutes a day · no boring PDFs · just daily practice · ten minutes a day ·" />
        </div>
      </div>

      {/* ── Bento ── */}
      <section className="page-wrap pt-20 pb-[110px]">
        <h2 className="mb-12 max-w-[1000px] font-display text-[clamp(48px,7vw,104px)] leading-[0.92] font-extrabold tracking-[-0.05em]">
          <span className="font-serif font-normal tracking-[-0.01em] text-lime italic">everything</span> you need for the GK section.
        </h2>
        <div className="flex flex-wrap gap-5">
          <Link href="/quiz" className="relative flex min-h-[340px] min-w-0 flex-[2_1_520px] flex-col gap-3.5 overflow-hidden rounded-[34px] border-[3px] border-white bg-lime p-[30px] text-ink">
            <span className="flex items-center gap-2 self-start rounded-full bg-ink px-3 py-[7px] text-xs font-extrabold tracking-[0.14em] text-white">
              <span className="anim-pulse block size-2 rounded-full bg-pink" />EVERY MORNING
            </span>
            <h3 className="mt-auto flex flex-wrap items-baseline gap-x-3.5">
              <span className="font-display text-[clamp(72px,9vw,128px)] leading-[0.85] font-extrabold tracking-[-0.07em]">DAILY</span>
              <span className="font-serif text-[clamp(56px,7vw,96px)] leading-[0.85] font-normal italic">drop</span>
            </h3>
            <p className="max-w-[460px] text-[17px] leading-normal font-medium">15 fresh questions from the last 24 hours of news, mixed with J&amp;K GK. Every answer comes with a short "why".</p>
          </Link>

          <div className="relative flex min-h-[340px] min-w-0 flex-[1_1_300px] rotate-[1.5deg] flex-col gap-3.5 rounded-[34px] border-[3px] border-white bg-pink p-[30px] text-ink">
            <h3 className="font-serif text-[44px] leading-none font-normal italic">
              <Link href="/jk-gk" className="after:absolute after:inset-0 after:rounded-[34px]">J&amp;K GK, topic by topic</Link>
            </h3>
            <div className="mt-auto flex flex-wrap gap-2">
              {JK_TOPIC_CHIPS.map(([label, topic]) => (
                <Link key={topic} href={`/jk-gk?topic=${topic}#topic-detail`} className="relative rounded-full border-[2.5px] border-ink bg-white px-3.5 py-1.5 text-sm font-extrabold hover:bg-lime">{label}</Link>
              ))}
            </div>
          </div>

          <Link href="/league" className="flex min-h-[340px] min-w-0 flex-[1_1_300px] -rotate-[1.5deg] flex-col gap-2 overflow-hidden rounded-[34px] border-[3px] border-white bg-electric px-[30px] pt-[30px] text-white">
            <h3 className="font-serif text-[44px] leading-none font-normal italic">district league</h3>
            <p className="text-[15px] leading-[1.45] text-mist">Every quiz earns XP for your district. Which one is the sharpest this week?</p>
            <Podium heights={[110, 146, 80]} />
          </Link>

          <div className="flex min-h-[280px] min-w-0 flex-[1_1_260px] flex-col gap-2.5 rounded-[34px] border-[3px] border-white bg-orange p-[30px] text-ink">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
              <circle cx="12" cy="19.5" r="1.2" fill="currentColor" />
            </svg>
            <h3 className="mt-auto font-display text-5xl leading-[0.95] font-extrabold tracking-[-0.04em]">works on 2G</h3>
            <p className="text-[15px] leading-[1.45] font-medium">Lite pages and offline packs, for when the network drops.</p>
          </div>

          <Link href="/pyq" className="flex min-h-[280px] min-w-0 flex-[1_1_260px] rotate-1 flex-col gap-2.5 rounded-[34px] border-[3px] border-white bg-white p-[30px] text-ink">
            <span className="font-display text-7xl leading-[0.9] font-extrabold tracking-[-0.06em]">PYQs</span>
            <h3 className="mt-auto font-serif text-[34px] leading-none font-normal italic">by exam and year</h3>
            <p className="text-[15px] leading-[1.45] font-medium">Previous JKSSB papers, sorted and explained.</p>
          </Link>

          <Link href="/mock-tests" className="flex min-h-[280px] min-w-0 flex-[1_1_260px] -rotate-1 flex-col gap-2.5 rounded-[34px] border-[3px] border-white bg-lilac p-[30px] text-ink">
            <span className="font-display text-7xl leading-[0.9] font-extrabold tracking-[-0.06em]">mocks</span>
            <h3 className="mt-auto font-serif text-[34px] leading-none font-normal italic">real pattern, real timer</h3>
            <p className="text-[15px] leading-[1.45] font-medium">Full-length tests with negative marking and a topic-wise report.</p>
          </Link>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="bg-cream text-ink">
        <div className="page-wrap py-[100px]">
          <h2 className="mb-14 font-serif text-[clamp(56px,8vw,120px)] leading-[0.9] font-normal italic">how it works</h2>
          <div className="flex flex-wrap gap-10">
            {STEPS.map((s) => (
              <div key={s.n} className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 border-t-[3px] border-ink pt-5">
                <span className="font-display text-[120px] leading-[0.8] font-extrabold tracking-[-0.06em] text-transparent [-webkit-text-stroke:2.5px_#0B0B0F]">{s.n}</span>
                <h3 className="font-display text-[32px] font-extrabold tracking-[-0.03em]">{s.title}</h3>
                <p className="text-[17px] leading-normal">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Exams ── */}
      <section className="overflow-hidden bg-lime text-ink">
        <div className="page-wrap py-[100px]">
          <h2 className="mb-10 max-w-[1000px] font-display text-[clamp(48px,7vw,104px)] leading-[0.92] font-extrabold tracking-[-0.05em]">
            built for every <span className="font-serif font-normal tracking-[-0.01em] italic">JKSSB</span> post.
          </h2>
          <div className="flex flex-wrap gap-3.5">
            {EXAMS.map((label, i) => (
              <Link
                key={label}
                href={`/mock-tests?exam=${encodeURIComponent(label)}#pick`}
                className="rounded-full border-[3px] border-ink px-[26px] py-3.5 font-display text-[clamp(22px,2.6vw,34px)] font-extrabold tracking-[-0.02em] shadow-[4px_4px_0_#0B0B0F]"
                style={{ background: EXAM_FILLS[i], color: EXAM_FILLS[i] === "#0B0B0F" ? "#D4FF3F" : "#0B0B0F", transform: `rotate(${i % 2 ? 2 : -2}deg)` }}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="relative overflow-hidden bg-ink">
        <div className="page-wrap relative flex flex-col items-center gap-5 pt-[120px] pb-[110px] text-center">
          <span className="font-serif text-[clamp(36px,4vw,60px)] leading-none italic">your first quiz takes ten minutes.</span>
          <h2 className="font-display text-[clamp(130px,19vw,300px)] leading-[0.8] font-extrabold tracking-[-0.08em] text-lime">lock in.</h2>
          <Link href="/signup" className="mt-[26px] flex h-[72px] items-center gap-3.5 rounded-full bg-lime pr-2.5 pl-[30px] font-display text-2xl font-extrabold text-ink shadow-[6px_6px_0_#FF8AD1]">
            start for free
            <ArrowCircle size={52} />
          </Link>
          <span className="absolute top-[90px] left-[6%] -rotate-[10deg] rounded-2xl border-[3px] border-white bg-pink px-3.5 py-2 text-base font-extrabold text-ink max-md:hidden">Google or phone sign-in</span>
          <span className="absolute right-[7%] bottom-[120px] rotate-[8deg] rounded-2xl border-[3px] border-white bg-electric px-3.5 py-2 text-base font-extrabold text-white max-md:hidden">no credit card</span>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t-[1.5px] border-zinc-800">
        <div className="page-wrap flex flex-wrap justify-between gap-10 pt-14 pb-10">
          <div className="flex flex-[1_1_280px] flex-col gap-3">
            <span className="flex items-center gap-2 font-display text-[28px] font-extrabold tracking-[-0.02em]">
              <Sparkle size={26} fill="#D4FF3F" />curryaf
            </span>
            <p className="max-w-[320px] text-sm leading-[1.55] text-zinc-400">
              Daily GK practice for JKSSB aspirants. Made in Jammu &amp; Kashmir. An independent platform, not affiliated with JKSSB.
            </p>
          </div>
          <div className="nav-links flex flex-wrap gap-12 text-[15px]">
            {[
              { head: "PRACTICE", links: [["Current Affairs", "/current-affairs"], ["J&K GK", "/jk-gk"], ["Static GK", "/static-gk"], ["PYQs", "/pyq"], ["Mock Tests", "/mock-tests"]] },
              { head: "CURRYAF", links: [["About", "/about"], ["District League", "/league"], ["Contact", "/about#contact"]] },
              { head: "LEGAL", links: [["Privacy", "/privacy"], ["Terms", "/terms"], ["Refunds", "/refunds"]] },
            ].map((col) => (
              <div key={col.head} className="flex flex-col gap-2.5">
                <span className="text-xs font-extrabold tracking-[0.14em] text-lime">{col.head}</span>
                {col.links.map(([label, href]) => (
                  <Link key={label} href={href}>{label}</Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
