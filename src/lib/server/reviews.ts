import { randomUUID } from "node:crypto";
import { revalidateTag, unstable_cache } from "next/cache";
import { clean } from "@/lib/phone";
import { REVIEW_PHOTOS, isUploadedPhoto, siteSettings } from "@/lib/site";
import type { Product, Review } from "@/lib/types";
import { db, dbEnabled, ensureSchema } from "./db";
import { loadShop } from "./catalog";
import { savePhoto } from "./photoStore";

/** One photo sent with a review, in both sizes, already checked to be a real JPG/PNG/WebP (see the route). */
export type ReviewPhoto = { full: { bytes: Uint8Array<ArrayBuffer>; type: string }; thumb: { bytes: Uint8Array<ArrayBuffer>; type: string } };

/** What the website shows of a review: never whether it was typed in by the shop, nor the name on an anonymous one. */
export interface PublicReview {
  id: string;
  productId: string;
  productName: string;
  name: string;
  rating: number;
  text: string;
  photos: string[];
  createdAt: number;
}

const view = (r: Review): PublicReview => ({
  id: r.id,
  productId: r.productId,
  productName: r.productName ?? "",
  name: r.anonymous || !r.name.trim() ? "Anonymous" : r.name,
  rating: r.rating,
  text: r.text,
  // only photos uploaded to the shop's own storage (never an address typed in from elsewhere)
  photos: (r.photos ?? []).filter(isUploadedPhoto).slice(0, REVIEW_PHOTOS),
  createdAt: r.createdAt,
});

/** Tag of the cached reviews: refreshReviews() expires them. */
export const REVIEWS_TAG = "reviews";

// kept in Next's data cache like the catalogue (see catalog.ts), so page views don't read the database; a failed read
// throws, so it is never cached as "no reviews"
const cachedReviews = unstable_cache(
  async (productId: string, limit: number): Promise<PublicReview[]> => {
    await ensureSchema();
    const rows = productId
      ? await db()<{ data: Review }[]>`
          select data from gr_docs where kind = 'review' and data->>'productId' = ${productId} and (data->>'approved')::boolean
          order by (data->>'createdAt')::bigint desc limit ${limit}`
      : await db()<{ data: Review }[]>`
          select data from gr_docs where kind = 'review' and (data->>'approved')::boolean
          order by (data->>'createdAt')::bigint desc limit ${limit}`;
    return rows.map((r) => view(r.data));
  },
  ["store-reviews", "2"],
  { tags: [REVIEWS_TAG], revalidate: 600 },
);

/** Approved reviews, newest first: for one product, or the newest across the shop. */
export async function loadReviews(productId?: string, limit = 50): Promise<PublicReview[]> {
  if (!dbEnabled()) return [];
  try {
    return await cachedReviews(productId ?? "", limit);
  } catch (e) {
    console.error("reviews failed", e);
    return [];
  }
}

/** A review was added, approved, changed or deleted: the next page view reads the database again. */
export function refreshReviews() {
  revalidateTag(REVIEWS_TAG, { expire: 0 });
}

export class ReviewError extends Error {
  constructor(
    public status: number,
    public body: Record<string, unknown>,
  ) {
    super(String(body.error));
  }
}

/** A review written on the website. It goes live at once, or waits for the shop, as the Website settings say. */
export async function addReview(body: Record<string, unknown>, opts: { hold?: boolean; photos?: ReviewPhoto[] } = {}): Promise<{ review: PublicReview; approved: boolean }> {
  // a customer can post without their name, or tick "anonymous": it shows as "Anonymous" (a name typed anyway is kept
  // for the shop only)
  const anonymous = body.anonymous === true;
  const name = clean(body.name).slice(0, 60);
  const text = String(body.text ?? "").trim().replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").slice(0, 1000);
  const rating = Math.round(Number(body.rating) || 0);
  const productId = typeof body.productId === "string" ? body.productId.slice(0, 100) : "";
  const fields: Record<string, string> = {};
  // everything is optional - stars, words, photos and the name (no name shows as "Anonymous") - but not all at once
  if (!(rating >= 0 && rating <= 5)) fields.rating = "Please pick 1 to 5 stars.";
  else if (!rating && !text && !opts.photos?.length) fields.form = "Please add stars, a few words or a photo.";
  if (Object.keys(fields).length) throw new ReviewError(422, { error: "invalid", fields });

  await ensureSchema();
  const [row] = productId ? await db()<{ data: Product }[]>`select data from gr_docs where kind = 'product' and id = ${productId}` : [];
  if (productId && !row) throw new ReviewError(404, { error: "not found", message: "This product isn't on the website any more." });
  const settings = siteSettings(await loadShop());
  // saved only once everything else checks out, so a refused review leaves no stray photos behind
  const photos: string[] = [];
  for (const p of (opts.photos ?? []).slice(0, REVIEW_PHOTOS)) photos.push(await savePhoto(p.full, p.thumb));
  const now = Date.now();
  const review: Review = {
    id: randomUUID(),
    productId,
    ...(row ? { productName: row.data.name.trim() } : {}),
    name,
    ...(anonymous ? { anonymous: true } : {}),
    rating,
    text,
    ...(photos.length ? { photos } : {}),
    approved: settings.autoApproveReviews && !opts.hold,
    source: "customer",
    createdAt: now,
    updatedAt: now,
  };
  await db()`insert into gr_docs (kind, id, data) values ('review', ${review.id}, ${db().json(review as never)})`;
  return { review: view(review), approved: review.approved };
}
