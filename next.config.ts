import type { NextConfig } from "next";

/** Addresses from the earlier exam-prep product, sent to their closest equivalent in the English app. */
const RETIRED: [string, string][] = [
  ["/dashboard", "/home"],
  ["/stats", "/progress"],
  ["/saved", "/words"],
  ["/profile", "/me"],
  ["/league", "/leaderboard"],
  ["/quiz", "/practice"],
  ["/results", "/progress"],
  ["/exam", "/practice"],
  ["/mock-tests", "/practice"],
  ["/pyq", "/practice"],
  ["/weak-spot", "/revision"],
  ["/jk-gk", "/accents"],
  ["/static-gk", "/practice/grammar"],
  ["/current-affairs", "/practice/slang"],
  ["/checkout", "/subscription"],
];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/signup", has: [{ type: "query", key: "mode", value: "login" }], destination: "/login", permanent: true },
      { source: "/signup", destination: "/join", permanent: true },
      ...RETIRED.flatMap(([from, to]) => [
        { source: from, destination: to, permanent: true },
        { source: `${from}/:path*`, destination: to, permanent: true },
      ]),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // The microphone is used for speaking practice, on this site only.
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
