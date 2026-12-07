import { loadCatalog } from "@/lib/server/catalog";
import { type PublicProduct, plainText } from "@/lib/site";
import { SITE_URL, absoluteUrl, cleanName, productPath } from "@/lib/seo";

/**
 * goroundbd.com/google-products.xml: the product feed Google Merchant Center fetches every day (Products > Add products
 * > from a file > link), so the shop's products show in Google Shopping with their price. Every product on the website
 * with a photo - one entry per variant (500 ml, Large…), grouped by item_group_id - with price and sale price, stock,
 * photos and category. Built from the cached catalogue, so an admin edit is in the next fetch.
 */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
const money = (n: number) => `${n.toFixed(2)} BDT`;
const tag = (name: string, value: string | number | undefined | null) => (value === undefined || value === null || value === "" ? "" : `<g:${name}>${esc(String(value))}</g:${name}>`);

function items(p: PublicProduct): string[] {
  const url = `${SITE_URL}${productPath(p)}`;
  const name = cleanName(p.name);
  const description = (plainText(p.description).replace(/\s+/g, " ").trim() || name).slice(0, 5000);
  const images = p.images.map(absoluteUrl);
  const type = [p.category, p.subcategory, p.subsubcategory].filter(Boolean).join(" > ");
  const shared = [
    tag("description", description),
    tag("condition", "new"),
    tag("brand", p.brand),
    // plants and most accessories have no barcode (GTIN) or maker's part number
    tag("identifier_exists", "no"),
    tag("product_type", type),
  ];
  // listed price, and the sale price while discounted (Google shows the old one crossed out)
  const pricing = (price: number, regular: number) => (regular > price ? tag("price", money(regular)) + tag("sale_price", money(price)) : tag("price", money(price)));
  const item = (fields: string[]) => `<item>${fields.join("")}</item>`;

  if (p.variants.length <= 1) {
    const only = p.variants[0];
    if (!images.length) return [];
    return [
      item([
        tag("id", p.id.slice(0, 8)),
        tag("title", name),
        tag("link", url),
        tag("image_link", images[0]),
        ...images.slice(1, 11).map((i) => tag("additional_image_link", i)),
        tag("availability", (only ? only.inStock : p.inStock) ? "in_stock" : "out_of_stock"),
        pricing(only ? only.price : p.price, only ? only.regularPrice : p.regularPrice),
        ...shared,
      ]),
    ];
  }
  return p.variants.flatMap((v) => {
    const image = v.image ? absoluteUrl(v.image) : images[0];
    if (!image) return [];
    return [
      item([
        tag("id", `${p.id.slice(0, 8)}-${v.id.slice(0, 8)}`),
        tag("item_group_id", p.id.slice(0, 8)),
        tag("title", `${name} - ${v.label}`),
        tag("link", `${url}?v=${encodeURIComponent(v.id)}`),
        tag("image_link", image),
        ...images.filter((i) => i !== image).slice(0, 10).map((i) => tag("additional_image_link", i)),
        tag("availability", v.inStock ? "in_stock" : "out_of_stock"),
        pricing(v.price, v.regularPrice),
        tag("size", v.label),
        ...shared,
      ]),
    ];
  });
}

export async function GET() {
  const { shop, products } = await loadCatalog();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${esc(shop.name)}</title><link>${SITE_URL}/</link><description>${esc(shop.name)} products</description>
${products.flatMap(items).join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=600" } });
}
