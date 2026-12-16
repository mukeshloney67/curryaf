import { z } from "zod";
import { handle, readJson, requireLearner } from "@/server/http";
import { completeTask, taskInput, TASKS } from "@/server/learn/daily";

export const POST = handle(async (req: Request, { params }: { params: Promise<{ task: string }> }) => {
  const task = z.enum(TASKS).parse((await params).task);
  return completeTask(await requireLearner(), task, await readJson(req, taskInput));
});
