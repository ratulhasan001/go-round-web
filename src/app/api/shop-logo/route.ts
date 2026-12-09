import sharp from "sharp";
import { db, dbEnabled, ensureSchema } from "@/lib/server/db";
import { logoImage } from "@/lib/server/logo";

export const dynamic = "force-dynamic";

/**
 * The logo as the website shows it: a 320 px WebP (the doors show it up to 150 px wide, so 2x for phone screens) -
 * ~23 KB instead of the ~127 KB PNG Settings saves. Receipts and PDFs read the saved logo itself, not this.
 * If the conversion fails the saved image is sent as it is.
 */
async function webLogo(img: { type: string; bytes: Buffer }) {
  try {
    const bytes = await sharp(img.bytes)
      .resize(320, 320, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
    return { type: "image/webp", bytes };
  } catch (e) {
    console.error("shop-logo: WebP conversion failed, sending the saved image", e);
    return img;
  }
}

/** Public: the shop logo shown on the customer form (it's printed on every receipt anyway). */
export async function GET() {
  if (!dbEnabled()) return new Response(null, { status: 404 });
  try {
    await ensureSchema();
    const [row] = await db()<{ logo: string | null }[]>`select data->>'logo' as logo from gr_docs where kind = 'shop' and id = 'shop'`;
    const saved = logoImage(row?.logo ?? "");
    if (!saved) return new Response(null, { status: 404 });
    const img = await webLogo(saved);
    return new Response(new Uint8Array(img.bytes), {
      headers: {
        "content-type": img.type,
        // the form links here with ?v=<hash of the logo>, so a new logo gets a new address; a fallback PNG isn't
        // kept for good, so the WebP replaces it once the conversion works again
        "cache-control": img === saved ? "public, max-age=3600" : "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (e) {
    console.error("GET /api/shop-logo failed", e);
    return new Response(null, { status: 503 });
  }
}
