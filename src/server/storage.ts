/**
 * Private file storage for uploaded exam papers. Supabase Storage in production; a folder under
 * .local/ in development when Supabase isn't set up. The browser uploads straight to storage
 * through a short-lived signed URL, so big PDFs never pass through a function.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { fail } from "./http";

const BUCKET = process.env.SUPABASE_BUCKET ?? "imports";
const LOCAL_DIR = path.join(process.cwd(), ".local", "uploads");
export const MAX_UPLOAD_MB = 40;

const supabaseUrl = () => process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

export function storageMode(): "supabase" | "local" | "off" {
  if (supabaseUrl() && serviceKey()) return "supabase";
  return process.env.NODE_ENV !== "production" ? "local" : "off";
}

let client: SupabaseClient | null = null;
let bucketReady = false;

/** Server-only client with the service key. Never sent to the browser. */
async function bucket() {
  client ??= createClient(supabaseUrl()!, serviceKey()!, { auth: { persistSession: false, autoRefreshToken: false } });
  if (!bucketReady) {
    const { data } = await client.storage.getBucket(BUCKET);
    if (!data) {
      const { error } = await client.storage.createBucket(BUCKET, { public: false, fileSizeLimit: `${MAX_UPLOAD_MB}MB`, allowedMimeTypes: ["application/pdf"] });
      if (error && !/exists/i.test(error.message)) throw error;
    }
    bucketReady = true;
  }
  return client.storage.from(BUCKET);
}

const safe = (p: string) => {
  if (!/^[a-z0-9/_.-]+$/i.test(p) || p.includes("..")) fail(400, "Bad file path.");
  return p;
};

export type UploadTarget = { url: string; method: "PUT"; headers: Record<string, string> };

/** Where the browser should PUT a file. */
export async function uploadTarget(p: string): Promise<UploadTarget> {
  const mode = storageMode();
  if (mode === "off") fail(503, "File storage isn't set up. Connect Supabase first.", "storage_off");
  if (mode === "local") return { url: `/api/admin/uploads/local?path=${encodeURIComponent(safe(p))}`, method: "PUT", headers: { "content-type": "application/pdf" } };
  const b = await bucket();
  const { data, error } = await b.createSignedUploadUrl(safe(p));
  if (error || !data) fail(502, "Couldn't prepare the upload. Try again.", "storage");
  return { url: data!.signedUrl, method: "PUT", headers: { "content-type": "application/pdf", "x-upsert": "false" } };
}

/** Dev only: the local stand-in for a signed upload URL. */
export async function putLocal(p: string, body: ArrayBuffer) {
  if (storageMode() !== "local") fail(404, "Not found.");
  if (body.byteLength > MAX_UPLOAD_MB * 1024 * 1024) fail(413, `That file is over ${MAX_UPLOAD_MB} MB.`);
  const file = path.join(LOCAL_DIR, safe(p));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(body));
}

/** A short-lived link to read a stored file, or null in local mode (the caller streams it instead). */
export async function readLink(p: string): Promise<string | null> {
  if (storageMode() === "local") return null;
  const { data, error } = await (await bucket()).createSignedUrl(safe(p), 600);
  if (error || !data) fail(502, "Couldn't open the file. Try again.", "storage");
  return data!.signedUrl;
}

export async function readStored(p: string): Promise<Buffer> {
  if (storageMode() === "local") return readFile(path.join(LOCAL_DIR, safe(p)));
  const { data, error } = await (await bucket()).download(safe(p));
  if (error || !data) throw new Error(`Couldn't read ${p}`);
  return Buffer.from(await data.arrayBuffer());
}

export async function removeStored(paths: string[]) {
  if (!paths.length) return;
  if (storageMode() === "local") {
    await Promise.all(paths.map((p) => rm(path.join(LOCAL_DIR, safe(p)), { force: true })));
    return;
  }
  await (await bucket()).remove(paths.map(safe));
}
