import { handle, readJson, requireStudent } from "@/server/http";
import { verifyInput, verifyPayment } from "@/server/services/billing";

export const POST = handle(async (req) => verifyPayment(await requireStudent(), await readJson(req, verifyInput)));
