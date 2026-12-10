import { NextResponse } from "next/server";
import { clientIp } from "@/lib/server/auth";
import { allow, tooMany } from "@/lib/server/rateLimit";
import { dbEnabled } from "@/lib/server/db";
import { PHOTO_TYPES, sniffPhoto } from "@/lib/server/photoStore";
import { ReviewError, addReview, loadReviews, refreshReviews, type ReviewPhoto } from "@/lib/server/reviews";
import { REVIEW_PHOTOS } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Public: approved reviews of a product (?product=<id>), or the newest ones across the shop. */
export async function GET(req: Request) {
  const product = new URL(req.url).searchParams.get("product") ?? undefined;
  return NextResponse.json({ reviews: await loadReviews(product?.slice(0, 100), product ? 50 : 12) });
}

// the browser scales each photo to 1400 px (a few hundred KB), so these only stop abuse; the whole request has to stay
// under Vercel's 4.5 MB body limit
const MAX_PHOTO = 2 * 1024 * 1024;
const MAX_TOTAL = 4.3 * 1024 * 1024;

class BadPhoto extends Error {}

/** The photos of a multipart review: fields "full" and "thumb", one of each per photo, in the same order. */
async function readPhotos(form: FormData): Promise<ReviewPhoto[]> {
  const full = form.getAll("full");
  const small = form.getAll("thumb");
  if (full.length !== small.length || full.length > REVIEW_PHOTOS) throw new BadPhoto(`Please add up to ${REVIEW_PHOTOS} photos.`);
  let total = 0;
  const read = async (b: FormDataEntryValue) => {
    if (!(b instanceof Blob) || b.size === 0 || b.size > MAX_PHOTO) throw new BadPhoto("One of the photos is too large. Please try a smaller one.");
    total += b.size;
    const bytes = new Uint8Array(await b.arrayBuffer());
    const type = sniffPhoto(bytes); // by its bytes, not what the browser says it is
    if (!type || !PHOTO_TYPES.includes(type)) throw new BadPhoto("Please use JPG, PNG or WebP photos.");
    return { bytes, type };
  };
  const out: ReviewPhoto[] = [];
  for (let i = 0; i < full.length; i++) out.push({ full: await read(full[i]!), thumb: await read(small[i]!) });
  if (total > MAX_TOTAL) throw new BadPhoto("The photos are too large together. Please send fewer.");
  return out;
}

/** Public: a customer writes a review (JSON, or multipart with the fields in "data" and photos). */
export async function POST(req: Request) {
  if (!(await allow(`review:${clientIp(req)}`, 10, 60))) return tooMany("You've sent several reviews already. Please try again later.");
  if (!dbEnabled()) return NextResponse.json({ error: "offline", message: "Reviews aren't switched on yet." }, { status: 503 });
  let body: Record<string, unknown>;
  let photos: ReviewPhoto[] = [];
  try {
    if ((req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
      const form = await req.formData();
      body = JSON.parse(String(form.get("data") ?? ""));
      photos = await readPhotos(form);
    } else body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("not an object");
  } catch (e) {
    if (e instanceof BadPhoto) return NextResponse.json({ error: "invalid", fields: { photos: e.message } }, { status: 422 });
    return NextResponse.json({ error: "bad request", message: "Please refresh the page and try again." }, { status: 400 });
  }
  // bots fill the hidden trap field (gr_hp), but so do some phone browsers' autofill - so a filled trap never refuses the
  // review, it only holds it back until the shop approves it
  const suspect = typeof body.gr_hp === "string" && !!body.gr_hp.trim();
  try {
    const added = await addReview(body, { hold: suspect, photos });
    if (added.approved) refreshReviews(); // it's live: the review lists show it from the next page view
    return NextResponse.json({ ok: true, ...added });
  } catch (e) {
    if (e instanceof ReviewError) return NextResponse.json(e.body, { status: e.status });
    console.error("POST /api/site/reviews failed", e);
    return NextResponse.json({ error: "unavailable", message: "Something went wrong on our side. Please try again in a minute." }, { status: 503 });
  }
}
