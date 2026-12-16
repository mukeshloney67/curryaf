import { SiteProviders } from "@/lib/providers";

/** CurryAF: the public site, sign-in, and the signed-in app. */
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
