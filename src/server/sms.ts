/**
 * Sending sign-in codes by SMS.
 *
 * No SMS provider is connected yet ("Google only for now"). Until one is:
 * - in development the code is printed in the terminal running `npm run dev`;
 * - in production phone sign-in is switched off and the sign-up page shows Google only.
 *
 * To connect one later, set SMS_PROVIDER and fill in `sendViaProvider` below.
 */

export type OtpMode = "sms" | "console" | "off";

export function phoneOtpMode(): OtpMode {
  if (process.env.SMS_PROVIDER) return "sms";
  if (process.env.NODE_ENV !== "production" || process.env.PHONE_OTP_CONSOLE === "1") {
    // Never print codes on a real deployment, whatever the flag says.
    return process.env.VERCEL_ENV === "production" ? "off" : "console";
  }
  return "off";
}

export async function sendOtp(phone: string, code: string) {
  const mode = phoneOtpMode();
  if (mode === "console") {
    console.log(`\n[sign-in code] ${phone}: ${code}  (development only: no SMS is sent)\n`);
    return;
  }
  if (mode === "sms") return sendViaProvider(phone, code);
  throw new Error("Phone sign-in is not available yet.");
}

async function sendViaProvider(phone: string, code: string): Promise<void> {
  void phone;
  void code;
  throw new Error(`SMS provider "${process.env.SMS_PROVIDER}" is not wired up yet.`);
}
