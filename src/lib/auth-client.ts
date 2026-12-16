"use client";

/** Better Auth in the browser: email and password, Google, phone codes, and sign-out. */
import { createAuthClient } from "better-auth/react";
import { phoneNumberClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({ plugins: [phoneNumberClient()] });

/** "98765 43210" or "+91 9876543210" → "+919876543210". */
export const toE164 = (digits: string) => `+91${digits.replace(/\D/g, "").slice(-10)}`;
