import { handle, readJson, requireAdmin } from "@/server/http";
import { createImport, listImports, newImportInput } from "@/server/services/imports";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  await requireAdmin();
  return { imports: await listImports() };
});

/** Creates the import and returns where to upload the PDF (and key). Then call /read. */
export const POST = handle(async (req) => createImport(await requireAdmin(), await readJson(req, newImportInput)));
