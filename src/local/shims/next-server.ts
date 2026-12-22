/** next/server for the local edition: route handlers only need NextResponse.json. */
export const NextResponse = {
  json: (body: unknown, init?: ResponseInit) => Response.json(body, init),
  redirect: (url: string | URL, status = 307) => new Response(null, { status, headers: { location: String(url) } }),
  next: () => new Response(null),
};
export type NextRequest = Request;
