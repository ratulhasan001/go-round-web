"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, MessageSquarePlus, Star, X } from "lucide-react";
import { imageFiles, scaledPhoto } from "@/lib/photos";
import type { PublicReview } from "@/lib/server/reviews";
import { REVIEW_PHOTOS, avgRating, thumb } from "@/lib/site";
import { useShop } from "./StoreContext";
import { SeaField, SeaInput, SeaTextarea, btn, cx } from "./ui";


export function Stars({ value, className, size = "size-4" }: { value: number; className?: string; size?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-0.5", className)} aria-label={`${Math.round(value * 10) / 10} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cx(size, i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "fill-sea-line text-sea-line")} aria-hidden />
      ))}
    </span>
  );
}

// always in Bangladesh time, so the server and the browser print the same date
const when = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

/** A review photo shown full size over the page (click, Escape or the X closes it). */
function PhotoViewer({ src, onClose }: { src: string; onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Review photo" onClick={onClose} className="fixed inset-0 z-[90] grid place-items-center bg-black/80 p-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- customer's uploaded photo */}
      <img src={src} alt="Photo from the review" className="max-h-full max-w-full rounded-xl object-contain" />
      <button type="button" onClick={onClose} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/90 text-sea-ink" aria-label="Close photo">
        <X className="size-5" />
      </button>
    </div>
  );
}

export function ReviewCard({ r, showProduct }: { r: PublicReview; showProduct?: boolean }) {
  const [open, setOpen] = useState("");
  const photos = r.photos ?? []; // (cards cached before photos existed have none)
  return (
    <figure className="flex h-full flex-col rounded-[22px] border border-sea-line bg-sea-paper p-5">
      {r.rating > 0 && <Stars value={r.rating} className="mb-3" />}
      {r.text ? <blockquote className="whitespace-pre-line text-[14.5px] leading-relaxed text-sea-body">{r.text}</blockquote> : null}
      {photos.length > 0 && (
        <div className={cx("flex flex-wrap gap-2", (r.rating > 0 || r.text) && "mt-3")}>
          {photos.map((src, i) => (
            <button key={src} type="button" onClick={() => setOpen(src)} className="size-16 overflow-hidden rounded-xl border border-sea-line bg-sea-sand/40 transition hover:opacity-90" aria-label={`Open photo ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- customer's uploaded photo */}
              <img src={thumb(src)} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {open && <PhotoViewer src={open} onClose={() => setOpen("")} />}
      <span className="flex-1" aria-hidden />
      <figcaption className="mt-4 text-[13px]">
        <span className="font-extrabold text-sea-ink">{r.name}</span>
        <span className="text-sea-muted"> · {when(r.createdAt)}</span>
        {showProduct && r.productName && <span className="mt-0.5 block truncate font-semibold text-sea-leaf">{r.productName}</span>}
      </figcaption>
    </figure>
  );
}

/**
 * A product's reviews, and the form customers write one with. With `page` (the Customer reviews page) it lists every
 * review in the shop, says which product each is about, and the form reviews the shop itself (productId "").
 */
export function ProductReviews({ productId, initial, page }: { productId: string; initial: PublicReview[]; page?: boolean }) {
  const { online } = useShop();
  const [list, setList] = useState(initial);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", anonymous: false, rating: 0, text: "", gr_hp: "" });
  const [pics, setPics] = useState<{ file: File; url: string }[]>([]);
  const [dragging, setDragging] = useState(false);
  const pickRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const avg = avgRating(list);
  const Heading = page ? "h1" : "h2";

  const addPics = (files: Iterable<File>) => {
    const imgs = imageFiles(files);
    const room = REVIEW_PHOTOS - pics.length;
    setErrors((er) => ({ ...er, photos: !imgs.length ? "Please choose photos (JPG, PNG, WebP or HEIC)." : imgs.length > room ? `Up to ${REVIEW_PHOTOS} photos per review.` : "" }));
    const added = imgs.slice(0, Math.max(0, room)).map((file) => ({ file, url: URL.createObjectURL(file) }));
    if (added.length) setPics([...pics, ...added]);
  };
  const dropPic = (i: number) => {
    URL.revokeObjectURL(pics[i]!.url);
    setPics(pics.filter((_, j) => j !== i));
  };
  const clearPics = () => {
    pics.forEach((x) => URL.revokeObjectURL(x.url));
    setPics([]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrors({});
    try {
      let res: Response;
      if (pics.length) {
        // each photo is scaled down here first (any size from the phone is fine), then sent with the review
        let scaled: { full: Blob; thumb: Blob }[];
        try {
          scaled = await Promise.all(pics.map((p) => scaledPhoto(p.file)));
        } catch {
          setErrors({ photos: "Couldn't read one of the photos - try another, or save it as a JPG." });
          setBusy(false);
          return;
        }
        const form = new FormData();
        form.set("data", JSON.stringify({ ...f, productId }));
        scaled.forEach((x, i) => {
          form.append("full", x.full, `photo${i}`);
          form.append("thumb", x.thumb, `photo${i}-t`);
        });
        res = await fetch("/api/site/reviews", { method: "POST", body: form });
      } else res = await fetch("/api/site/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, productId }) });
      const b = await res.json().catch(() => ({}));
      if (res.ok && b.review) {
        if (b.approved) setList((l) => [b.review, ...l]);
        setDone(b.approved ? "Thank you! Your review is up." : "Thank you! Your review will appear once we've checked it.");
        setF({ name: "", anonymous: false, rating: 0, text: "", gr_hp: "" });
        clearPics();
        setOpen(false);
      } else if (b.fields) setErrors(b.fields);
      else setErrors({ form: b.message ?? `Something went wrong (error ${res.status}). Please try again.` });
    } catch {
      setErrors({ form: "You seem to be offline. Check your connection and try again." });
    }
    setBusy(false);
  };

  return (
    <section className={page ? "" : "mt-20"} id="reviews" aria-labelledby="reviews-h">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {page && <p className="store-eyebrow mb-3">Reviews</p>}
          <Heading id="reviews-h" className={page ? "font-serif text-[38px] leading-[1.04] sm:text-[52px]" : "font-serif text-[30px] sm:text-[38px]"}>
            Customer <em className="text-sea-teal">reviews</em>
          </Heading>
          <p className="mt-2 flex items-center gap-2 text-[14px] font-semibold text-sea-body">
            {list.length ? (
              <>
                {avg > 0 && (
                  <>
                    <Stars value={avg} /> {avg.toFixed(1)} out of 5 ·
                  </>
                )}{" "}
                {list.length} review{list.length === 1 ? "" : "s"}
              </>
            ) : (
              "No reviews yet - be the first to share how it went."
            )}
          </p>
        </div>
        {online && !open && (
          <button onClick={() => setOpen(true)} className={btn("outline", "md")}>
            <MessageSquarePlus className="size-4" /> Write a review
          </button>
        )}
      </div>
      {done && (
        <p role="status" className="mt-5 rounded-2xl bg-sea-leaf/10 px-4 py-3 text-[14px] font-semibold text-sea-ink">
          {done}
        </p>
      )}
      {open && (
        <form onSubmit={submit} noValidate className="mt-6 grid gap-4 rounded-[24px] border border-sea-line bg-sea-paper p-5 sm:grid-cols-2 sm:p-6">
          <SeaField label="Your rating (optional)" hint={f.rating ? "Tap the same star again to clear it" : undefined} error={errors.rating} className="sm:col-span-2">
            <div className="flex gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" role="radio" aria-checked={f.rating === i} aria-label={`${i} star${i === 1 ? "" : "s"}`} onClick={() => setF((x) => ({ ...x, rating: x.rating === i ? 0 : i }))} className="grid size-11 place-items-center rounded-full transition hover:bg-sea-sand/60 active:scale-90">
                  <Star className={cx("size-7", i <= f.rating ? "fill-amber-400 text-amber-400" : "text-sea-muted")} />
                </button>
              ))}
            </div>
          </SeaField>
          <div>
            <SeaField label={f.anonymous ? "Your name (optional, not shown)" : "Your name (optional)"} error={errors.name} htmlFor="r-name">
              <SeaInput
                id="r-name"
                value={f.name}
                onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))}
                autoComplete="name"
                placeholder={f.anonymous ? "Only we see it" : "Leave empty to post as Anonymous"}
                invalid={!!errors.name}
              />
            </SeaField>
            {/* post without a name: the review shows as "Anonymous" */}
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-sea-body">
              <input
                type="checkbox"
                checked={f.anonymous}
                onChange={(e) => {
                  setF((x) => ({ ...x, anonymous: e.target.checked }));
                  setErrors((er) => ({ ...er, name: "" }));
                }}
                className="size-4 accent-[#113A2D]"
              />
              Post anonymously
            </label>
          </div>
          <SeaField label="Your review (optional)" error={errors.text} className="sm:col-span-2" htmlFor="r-text">
            <SeaTextarea id="r-text" rows={4} value={f.text} onChange={(e) => setF((x) => ({ ...x, text: e.target.value }))} placeholder={page ? "How was your order, the products and our service?" : "How did it work in your tank?"} invalid={!!errors.text} />
          </SeaField>
          <SeaField label={`Photos (optional, up to ${REVIEW_PHOTOS})`} error={errors.photos} className="sm:col-span-2">
            <div
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes("Files")) return;
                e.preventDefault(); // (otherwise the browser opens the file)
                e.dataTransfer.dropEffect = "copy";
                setDragging(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
              }}
              onDrop={(e) => {
                if (!e.dataTransfer.types.includes("Files")) return;
                e.preventDefault();
                setDragging(false);
                addPics(e.dataTransfer.files);
              }}
              className={cx("flex flex-wrap gap-2 rounded-2xl border-2 border-dashed p-2 transition", dragging ? "border-sea-teal bg-sea-teal/10" : "border-sea-line")}
            >
              {pics.map((p, i) => (
                <div key={p.url} className="relative size-20 overflow-hidden rounded-xl border border-sea-line bg-sea-sand/40">
                  {/* eslint-disable-next-line @next/next/no-img-element -- the customer's own photo, before upload */}
                  <img src={p.url} alt="" className="size-full object-cover" />
                  <button type="button" onClick={() => dropPic(i)} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-white/90 text-red-600 shadow" aria-label={`Remove photo ${i + 1}`}>
                    <X className="size-4" />
                  </button>
                </div>
              ))}
              {pics.length < REVIEW_PHOTOS && (
                <button type="button" onClick={() => pickRef.current?.click()} className="flex min-h-20 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-[13.5px] font-semibold text-sea-muted transition hover:bg-sea-sand/50 hover:text-sea-ink">
                  <ImagePlus className="size-5" /> {dragging ? "Drop the photos here" : "Add photos - tap, or drag them here"}
                </button>
              )}
              <input
                ref={pickRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files) addPics(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>
          </SeaField>
          <input name="gr_hp" value={f.gr_hp} onChange={(e) => setF((x) => ({ ...x, gr_hp: e.target.value }))} tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" className="absolute -left-[9999px] size-px opacity-0" aria-hidden />
          {errors.form && <p className="text-[13px] font-semibold text-red-600 sm:col-span-2">{errors.form}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={busy} className={btn("primary", "md")}>
              {busy && <Loader2 className="size-4 animate-spin" />} Post review
            </button>
            <button type="button" onClick={() => setOpen(false)} className={btn("ghost", "md")}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {list.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => (
            <ReviewCard key={r.id} r={r} showProduct={page} />
          ))}
        </div>
      )}
    </section>
  );
}
