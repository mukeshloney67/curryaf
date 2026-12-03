import { z } from "zod";
import { handle, readJson, requireAdmin } from "@/server/http";
import { deleteStory, storyInput, updateStory } from "@/server/services/admin-content";
type Ctx = { params: Promise<{ id: string }> };

const id = async (p: Ctx["params"]) => z.uuid().parse((await p).id);

export const PUT = handle(async (req, { params }: Ctx) => {
  await requireAdmin();
  return updateStory(await id(params), await readJson(req, storyInput));
});

export const DELETE = handle(async (_req, { params }: Ctx) => {
  await requireAdmin();
  return deleteStory(await id(params));
});
