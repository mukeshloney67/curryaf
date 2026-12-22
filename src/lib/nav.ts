/** Leaves the current screen with a full page load (after sign-out or deleting the account). */
export function hardGo(path: string) {
  window.location.href = path;
}
