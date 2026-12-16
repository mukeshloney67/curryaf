import { handle } from "@/server/http";
import { aiReady } from "@/server/ai";
import { signInOptions } from "@/server/learn/account";
import { FREE_LIMITS, prices } from "@/server/plans";
import { razorpayReady } from "@/server/services/billing";

/** Facts the public pages need: prices, whether checkout is open, sign-in options, limits. */
export const GET = handle(async () => ({
  prices: prices(),
  payments: razorpayReady() && Object.values(prices()).some(Boolean),
  freeLimits: FREE_LIMITS,
  auth: signInOptions(),
  ai: aiReady(),
}));
