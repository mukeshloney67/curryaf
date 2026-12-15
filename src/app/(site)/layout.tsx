import { SiteProviders } from "@/prototype/SiteProviders";

/** The redesigned CurryAF: public site, signed-in app and practice screens. Phase 1 prototype. */
export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="site-root">
      <a href="#main" className="sr-only z-[100] rounded-full bg-night px-4 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <SiteProviders>{children}</SiteProviders>
    </div>
  );
}
