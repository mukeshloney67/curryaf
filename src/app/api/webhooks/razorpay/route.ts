import { handle } from "@/server/http";
import { webhook } from "@/server/services/billing";

/** Razorpay calls this for payment events. Set its URL and secret in the Razorpay dashboard. */
export const POST = handle(async (req) => webhook(await req.text(), req.headers.get("x-razorpay-signature")));
