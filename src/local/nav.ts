/** Local edition of src/lib/nav.ts: the app lives in one page, so go to the route and reload it. */
export function hardGo(path: string) {
  window.location.hash = `#${path}`;
  window.location.reload();
}
