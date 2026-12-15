/** Draws the shareable story card (1080×1920), matching the preview on the results page. */
export const STORY_FILE = "curryaf-day-08.png";

export async function drawStory(score: number, total: number, day = 1): Promise<Blob> {
  await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue("--font-bricolage") || "sans-serif";
  const serif = css.getPropertyValue("--font-instrument") || "serif";

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");

  ctx.fillStyle = "#D4FF3F";
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "#0B0B0F";
  ctx.font = `800 48px ${display}`;
  ctx.fillText(`CURRYAF · DAY ${String(Math.max(1, day)).padStart(2, "0")}`, 90, 160);
  ctx.font = `800 640px ${display}`;
  ctx.fillText(String(score), 60, 900);
  ctx.font = `italic 200px ${serif}`;
  ctx.fillText(`/${total} today`, 90, 1130);
  ctx.font = `italic 160px ${serif}`;
  ctx.fillText("beat me?", 90, 1640);
  ctx.beginPath();
  ctx.roundRect(90, 1700, 520, 100, 50);
  ctx.fill();
  ctx.fillStyle = "#D4FF3F";
  ctx.font = `800 46px ${display}`;
  ctx.fillText("curryaf daily drop", 134, 1766);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"));
}
