/**
 * Sign-in: Google, and phone number + one-time code.
 * Users, sessions and codes live in our own database (Better Auth).
 */
import { betterAuth } from "better-auth";
import { eq } from "drizzle-orm";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { phoneNumber } from "better-auth/plugins/phone-number";
import { db } from "./db";
import * as schema from "./db/schema";
import { phoneOtpMode, sendOtp } from "./sms";

/** Indian mobile numbers only, written as +91 and ten digits. */
export const PHONE_RE = /^\+91[6-9]\d{9}$/;

export const PHONE_EMAIL_DOMAIN = "@phone.curryaf.invalid";
const phoneEmail = (p: string) => `${p.replace(/\D/g, "")}${PHONE_EMAIL_DOMAIN}`;

export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

const rateLimited = process.env.AUTH_RATE_LIMIT !== "off" || !!process.env.VERCEL;

export const auth = betterAuth({
  appName: "CurryAF",
  database: drizzleAdapter(db, { provider: "pg", schema }),
  telemetry: { enabled: false },
  user: {
    additionalFields: {
      role: { type: "string", input: false, defaultValue: "student", required: false },
    },
    deleteUser: { enabled: true },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  account: {
    // We never call Google's APIs, but if tokens are stored they should be unreadable.
    encryptOAuthTokens: true,
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
      // Phone sign-ups have no real email, so linking Google must allow a different one.
      allowDifferentEmails: true,
    },
  },
  socialProviders: googleEnabled()
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          prompt: "select_account",
        },
      }
    : {},
  rateLimit: {
    enabled: rateLimited,
    storage: "database",
    modelName: "rateLimit",
    window: 60,
    max: 60,
    customRules: {
      "/phone-number/send-otp": { window: 600, max: 10 },
      "/phone-number/verify": { window: 600, max: 20 },
    },
  },
  advanced: { cookiePrefix: "curryaf" },
  plugins: [
    phoneNumber({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 5,
      phoneNumberValidator: (p) => PHONE_RE.test(p),
      sendOTP: async ({ phoneNumber: to, code }) => {
        if (phoneOtpMode() === "off") throw new Error("Phone sign-in is not available yet.");
        await sendOtp(to, code);
      },
      signUpOnVerification: {
        // Better Auth needs an email for every user. This one can never receive mail.
        getTempEmail: phoneEmail,
        getTempName: () => "New student",
      },
      // A phone account's stand-in email is made from its number. When the number changes, move the
      // email with it, so whoever gets the old number later can still sign up with it.
      callbackOnVerification: async ({ phoneNumber: p, user: u }) => {
        if (u.email.endsWith(PHONE_EMAIL_DOMAIN) && u.email !== phoneEmail(p)) {
          await db.update(schema.user).set({ email: phoneEmail(p), updatedAt: new Date() }).where(eq(schema.user.id, u.id));
        }
      },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
