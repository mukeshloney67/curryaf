/**
 * Sending email: password resets, reminders and the weekly summary.
 *
 * Connected to Resend when RESEND_API_KEY and EMAIL_FROM are set. Without them, development prints
 * each email in the terminal running `npm run dev`, and production sends nothing (password reset
 * then tells people to use Google or a phone code instead).
 */

export type Mail = { to: string; subject: string; text: string; html?: string };

export const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** Whether emails go anywhere at all (a real provider, or the dev terminal). */
export function emailMode(): "resend" | "console" | "off" {
  if (emailReady()) return "resend";
  if (process.env.NODE_ENV !== "production" && process.env.VERCEL_ENV !== "production") return "console";
  return "off";
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** A plain, readable HTML version of a text email: paragraphs and clickable links. */
export function simpleHtml(text: string) {
  const body = text
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${escape(p).replace(/(https?:\/\/\S+)/g, '<a href="$1" style="color:#4A2DC4">$1</a>').replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#17132B;max-width:520px">${body}</div>`;
}

export async function sendEmail(mail: Mail) {
  const mode = emailMode();
  if (mode === "console") {
    console.log(`\n[email] to ${mail.to}: ${mail.subject}\n${mail.text}\n(development only: no email is sent)\n`);
    return { sent: false, printed: true };
  }
  if (mode === "off") throw new Error("Email isn't set up yet.");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html ?? simpleHtml(mail.text) }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.error("Resend error", res.status, await res.text().catch(() => ""));
    throw new Error("The email couldn't be sent.");
  }
  return { sent: true, printed: false };
}
