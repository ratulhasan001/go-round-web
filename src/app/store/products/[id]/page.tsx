import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { loadCatalog } from "@/lib/server/catalog";
import { keywordsFor } from "@/lib/server/seo";
import { storeLinks } from "@/lib/server/links";
import { type PublicProduct, type PublicShop, avgRating, plainText, tk } from "@/lib/site";
import { SITE_URL, absoluteUrl, cleanName, findProduct, productPath, returnPolicyData } from "@/lib/seo";
import type { PublicReview } from "@/lib/server/reviews";
import { JsonLd } from "@/components/store/JsonLd";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductDetail } from "@/components/store/ProductDetail";
import { ProductReviews } from "@/components/store/Reviews";
import { loadReviews } from "@/lib/server/reviews";
import { Reveal } from "@/components/store/Reveal";

// the address is /products/<name>-<short id> (see productPath); the original /products/<full id> still works
async function find(segment: string) {
  const { shop, products } = await loadCatalog();
  return { ...findProduct(products, segment), products, shop };
}

/** The price, or the range of a product's variant prices: "Tk 799 - Tk 5,699". */
const priceText = (p: PublicProduct) => (p.priceTo > p.price ? `${tk(p.price)} - ${tk(p.priceTo)}` : tk(p.price));

/**
 * One line under the title in search results: name, price - on sale, the regular price and the saving too
 * ("৳1,749 (regular price ৳2,000, save ৳251)") - sizes, then the start of the description.
 */
const summary = (p: PublicProduct) => {
  const sizes = p.variants.length > 1 ? ` Available in ${p.variants.map((v) => v.label).join(", ")}.` : "";
  const sale = p.priceTo <= p.price && p.regularPrice > p.price ? ` (regular price ${tk(p.regularPrice)}, save ${tk(p.regularPrice - p.price)})` : "";
  const lead = `${cleanName(p.name)} price in Bangladesh: ${priceText(p)}${sale}${p.inStock === false ? " (out of stock)" : ""}.${sizes}`;
  const text = plainText(p.description).replace(/\s+/g, " ").trim();
  const all = text ? `${lead} ${text}` : `${lead} Order online, pay with bKash, Nagad or bank transfer.`;
  return all.length > 160 ? `${all.slice(0, 157).replace(/\s+\S*$/, "")}...` : all;
};

export async function generateMetadata({ params }: PageProps<"/store/products/[id]">): Promise<Metadata> {
  const { product, shop } = await find((await params).id);
  if (!product) return { title: "Product not found", robots: { index: false } };
  const title = `${cleanName(product.name)} Price in Bangladesh`;
  const description = summary(product);
  const url = productPath(product);
  return {
    title,
    description,
    // the product, how people search for its price, and where it sits in the shop
    keywords: keywordsFor(shop, [
      cleanName(product.name),
      `${cleanName(product.name)} price in Bangladesh`,
      product.brand,
      product.brand && `${product.brand} Bangladesh`,
      product.category,
      product.subcategory,
      product.subsubcategory,
    ].filter((k): k is string => !!k?.trim())),
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: shop.name, locale: "en_BD", url, title, description, images: product.images.slice(0, 1).map((i) => absoluteUrl(i)) },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * Delivery for Google's product listings ("+৳135 delivery"): Google takes one rate for all of Bangladesh (it can't tell
 * inside Dhaka from outside) and mustn't show less than a customer pays, so it is the dearest standard home delivery
 * among the shop's courier rates (not hub pick-up, not ones quoted after the order) - the same flat rate as in Merchant
 * Center. Customers still pay their own rate at checkout. Free when one item already reaches the free-delivery amount. Plants leave on Sundays and Thursdays, so up to 4 days before dispatch, then 1-3 days on the
 * road. Null when the shop lists no fixed rate.
 */
function shippingFrom(shop: PublicShop) {
  const fees = shop.site.zones.filter((z) => !z.quote && z.fee > 0 && !/hub/i.test(z.name)).map((z) => z.fee);
  if (!fees.length) return null;
  const fee = Math.max(...fees);
  const free = shop.site.freeDeliveryOver;
  const days = (min: number, max: number) => ({ "@type": "QuantitativeValue", minValue: min, maxValue: max, unitCode: "DAY" });
  return (price: number) => ({
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: free > 0 && price >= free ? 0 : fee, currency: "BDT" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "BD" },
    deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: days(0, 4), transitTime: days(1, 3) },
  });
}

/**
 * What Google shows for a product: price and stock, rating stars, the shop it's from, where it sits in the shop.
 * Google's price line ("BDT 1,749.00" under the result) and merchant listings only read a plain Offer - not an
 * AggregateOffer - so a product sold one way gets one Offer, and one sold in several variants is a ProductGroup
 * whose variants each carry their own Offer (Google's format for variants).
 */
function productData(p: PublicProduct, url: string, shop: PublicShop, reviews: PublicReview[]) {
  const rated = reviews.filter((r) => r.rating >= 1 && r.rating <= 5);
  const name = cleanName(p.name);
  const shopName = shop.name;
  const shipping = shippingFrom(shop);
  const offer = (offerUrl: string, price: number, inStock: boolean, regularPrice = 0) => ({
    "@type": "Offer",
    url: offerUrl,
    price,
    priceCurrency: "BDT",
    // on sale: the old price too, which Google can show crossed out next to the price
    ...(regularPrice > price
      ? {
          priceSpecification: [
            { "@type": "UnitPriceSpecification", price, priceCurrency: "BDT" },
            { "@type": "UnitPriceSpecification", priceType: "https://schema.org/StrikethroughPrice", price: regularPrice, priceCurrency: "BDT" },
          ],
        }
      : {}),
    ...(shipping ? { shippingDetails: shipping(price) } : {}),
    hasMerchantReturnPolicy: returnPolicyData(p.returnable),
    availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@type": "Organization", name: shopName, url: SITE_URL },
  });
  const about = {
    "@id": `${url}#product`,
    name,
    url,
    image: p.images.map(absoluteUrl),
    description: plainText(p.description).replace(/\s+/g, " ").trim().slice(0, 5000) || name,
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.category ? { category: [p.category, p.subcategory, p.subsubcategory].filter(Boolean).join(" > ") } : {}),
    ...(rated.length
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: Number(avgRating(rated).toFixed(1)), reviewCount: rated.length, bestRating: 5, worstRating: 1 },
          review: rated.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
            ...(r.text ? { reviewBody: r.text } : {}),
            datePublished: new Date(r.createdAt).toISOString().slice(0, 10),
          })),
        }
      : {}),
  };
  const only = p.variants.length === 1 ? p.variants[0] : null;
  const main =
    p.variants.length > 1
      ? {
          "@type": "ProductGroup",
          ...about,
          productGroupID: p.id.slice(0, 8),
          ...(p.sku ? { sku: p.sku } : {}),
          variesBy: ["https://schema.org/size"],
          hasVariant: p.variants.map((v) => {
            const vUrl = `${url}?v=${encodeURIComponent(v.id)}`;
            return {
              "@type": "Product",
              name: `${name} - ${v.label}`,
              size: v.label,
              inProductGroupWithID: p.id.slice(0, 8),
              url: vUrl,
              ...((v.image || p.images[0]) ? { image: absoluteUrl(v.image || p.images[0]) } : {}),
              ...(v.sku ? { sku: v.sku } : {}),
              offers: offer(vUrl, v.price, v.inStock, v.regularPrice),
            };
          }),
        }
      : {
          "@type": "Product",
          ...about,
          ...((only?.sku || p.sku) ? { sku: only?.sku || p.sku } : {}),
          offers: offer(url, only ? only.price : p.price, only ? only.inStock : p.inStock !== false, only ? only.regularPrice : p.regularPrice),
        };
  return {
    "@context": "https://schema.org",
    "@graph": [
      main,
      {
        "@type": "BreadcrumbList",
        // Home > Shop > Plants > Stem plants > … > the product, as the shop's own category pages are addressed
        itemListElement: [
          { name: "Home", item: `${SITE_URL}/` },
          { name: "Shop", item: `${SITE_URL}/products` },
          ...(p.category ? [{ name: p.category, item: `${SITE_URL}/products?category=${encodeURIComponent(p.category)}` }] : []),
          ...(p.category && p.subcategory ? [{ name: p.subcategory, item: `${SITE_URL}/products?category=${encodeURIComponent(p.category)}&sub=${encodeURIComponent(p.subcategory)}` }] : []),
          ...(p.category && p.subcategory && p.subsubcategory
            ? [{ name: p.subsubcategory, item: `${SITE_URL}/products?category=${encodeURIComponent(p.category)}&sub=${encodeURIComponent(p.subcategory)}&type=${encodeURIComponent(p.subsubcategory)}` }]
            : []),
          { name: cleanName(p.name), item: url },
        ].map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
      },
    ],
  };
}

export default async function ProductPage({ params, searchParams }: PageProps<"/store/products/[id]">) {
  const { product, exact, variant: mergedVariant, products, shop } = await find((await params).id);
  if (!product) notFound();
  const L = await storeLinks();
  const asked = (await searchParams).v;
  const wanted = mergedVariant ?? (typeof asked === "string" ? asked : undefined);
  // an old address (the full id, the product's earlier name, or a product since merged into this one as a variant):
  // send people and search engines to the current one, with that variant picked
  if (!exact) permanentRedirect(`${L.store(productPath(product))}${wanted ? `?v=${encodeURIComponent(wanted)}` : ""}`);
  const reviews = await loadReviews(product.id);
  const related = products
    .filter((p) => p.id !== product.id && p.inStock)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Link href={L.store("/products")} className="mb-6 inline-flex items-center gap-1 text-[13.5px] font-bold text-sea-muted hover:text-sea-ink">
        <ChevronLeft className="size-4" /> Back to shop
      </Link>
      <JsonLd data={productData(product, `${SITE_URL}${productPath(product)}`, shop, reviews)} />
      <ProductDetail key={wanted ?? ""} p={product} variant={wanted} rating={{ avg: avgRating(reviews), count: reviews.length }} />
      <ProductReviews productId={product.id} initial={reviews} />
      {related.length > 0 && (
        <section className="mt-24">
          <Reveal>
            <h2 className="mb-8 font-serif text-[30px] sm:text-[38px]">
              You may also <em className="text-sea-teal">like</em>
            </h2>
          </Reveal>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
            {related.map((p, i) => (
              <Reveal key={p.id} delay={i * 70}>
                <ProductCard p={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
