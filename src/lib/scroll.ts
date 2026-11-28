/** Scrolls to a part of the page after a click changed what it shows. */
export function showSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-still");
  el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
}

export const showTopic = () => showSection("topic-detail");
