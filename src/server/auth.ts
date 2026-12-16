/**
 * Sign-in: email and password, Google, and phone number + one-time code.
 * Users, sessions and codes live in our own database (Better Auth). Password-reset and
 * verification emails go out through src/server/email.ts.
 */
import { betterAuth } from "better-auth";
import { eq } from "drizzle-orm";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { phoneNumber } from "better-auth/plugins/phone-number";
import { db } from "./db";
import * as schema from "./db/schema";
import { sendEmail } from "./email";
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
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // Learners can start straight away; the verification email is a nicety, not a gate.
    requireEmailVerification: false,
    autoSignIn: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your CurryAF password",
        text: `Hi ${user.name || "there"},\n\nSomeone (hopefully you) asked to reset your CurryAF password. Open this link within an hour to choose a new one:\n\n${url}\n\nIf it wasn't you, ignore this email and your password stays the same.`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      if (user.email.endsWith(PHONE_EMAIL_DOMAIN)) return;
      await sendEmail({
        to: user.email,
        subject: "Confirm your email for CurryAF",
        text: `Hi ${user.name || "there"},\n\nConfirm this is your email so we can send password resets and your weekly summary here:\n\n${url}\n\nNo account? Ignore this email.`,
      }).catch((e) => console.error("verification email failed", e instanceof Error ? e.message : e));
    },
  },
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
      "/sign-in/email": { window: 600, max: 20 },
      "/sign-up/email": { window: 3600, max: 10 },
      "/request-password-reset": { window: 3600, max: 5 },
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
        getTempName: () => "New learner",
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
