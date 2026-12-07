import type { MetadataRoute } from "next";
import { loadCatalog } from "@/lib/server/catalog";
import { SITE_URL, absoluteUrl, productPath } from "@/lib/seo";

// built from the live catalogue on every request (a new product is listed at once), never at build time
export const dynamic = "force-dynamic";

/**
 * /sitemap.xml: every page of the store a search engine should know - the main pages, each category of the shop and
 * every product, with its photos for image search. Personal pages (cart, checkout, account…) are left out.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await loadCatalog();
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" | "yearly") => ({ url: `${SITE_URL}${path}`, priority, changeFrequency });
  // every category, sub-category and type the shop's filters link to - each is a page of its own (see /products)
  const at = (c: string, s = "", t = "") => `/products?category=${encodeURIComponent(c)}${s ? `&sub=${encodeURIComponent(s)}` : ""}${t ? `&type=${encodeURIComponent(t)}` : ""}`;
  const categories = [
    ...new Set(
      products.flatMap((p) => (p.category ? [at(p.category), ...(p.subcategory ? [at(p.category, p.subcategory)] : []), ...(p.subcategory && p.subsubcategory ? [at(p.category, p.subcategory, p.subsubcategory)] : [])] : [])),
    ),
  ];
  return [
    page("/", 1, "daily"),
    page("/products", 0.9, "daily"),
    ...categories.map((path) => page(path, 0.8, "weekly")),
    // with the date it last changed, so search engines come back for edited products (price, stock, photos) first
    ...products.map((p) => ({ ...page(productPath(p), 0.7, "weekly"), ...(p.updatedAt ? { lastModified: new Date(p.updatedAt) } : {}), images: p.images.map(absoluteUrl) })),
    page("/wholesale", 0.6, "monthly"),
    page("/reviews", 0.5, "weekly"),
    page("/about", 0.5, "monthly"),
    page("/contact", 0.5, "monthly"),
    page("/faq", 0.5, "monthly"),
    page("/return-policy", 0.3, "yearly"),
    page("/payment-policy", 0.3, "yearly"),
    page("/privacy-policy", 0.2, "yearly"),
    page("/terms-and-conditions", 0.2, "yearly"),
  ];
}
