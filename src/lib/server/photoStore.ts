import { randomBytes } from "node:crypto";
import { PHOTO_BASE } from "@/lib/site";
import { db, ensureSchema } from "./db";
import { putPhoto, r2Enabled } from "./r2";

export const PHOTO_TYPES = ["image/webp", "image/jpeg", "image/png"];

/** The image type the bytes really are (by their first bytes, not what the sender says), or null. */
export function sniffPhoto(b: Uint8Array): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

/**
 * Saves one photo in its two sizes (the browser has already scaled them) and returns its address: in Cloudflare R2
 * when that is set up (see r2.ts), otherwise in the database. The thumbnail is the same address with "-t" on the end.
 */
export async function savePhoto(full: { bytes: Uint8Array<ArrayBuffer>; type: string }, small: { bytes: Uint8Array<ArrayBuffer>; type: string }): Promise<string> {
  let id = randomBytes(12).toString("base64url");
  while (id.endsWith("-t")) id = randomBytes(12).toString("base64url"); // "-t" marks the small copy (thumb())
  if (r2Enabled()) {
    await Promise.all([putPhoto(id, full.bytes, full.type), putPhoto(`${id}-t`, small.bytes, small.type)]);
    return `${PHOTO_BASE}${id}`;
  }
  await ensureSchema();
  await db()`insert into gr_images (id, mime, bytes) values (${id}, ${full.type}, ${Buffer.from(full.bytes)}), (${id + "-t"}, ${small.type}, ${Buffer.from(small.bytes)})`;
  return `/api/img/${id}`;
}
