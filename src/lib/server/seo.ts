import type { Metadata } from "next";
import type { PublicShop } from "@/lib/site";
import { SITE_URL, returnPolicyData } from "@/lib/seo";
import { loadCatalog } from "./catalog";

/** The picture shown when a store page is shared (WhatsApp, Facebook…), public/og.png, 1200 x 630. */
export const SHARE_IMAGE = { url: "/og.png", width: 1200, height: 630 };

/** How the shop describes itself in search results when a page has nothing more specific to say. */
// kept under 160 characters (with the tagline) so search results show it whole
export const shopDescription = (shop: PublicShop) =>
  `${shop.tagline}. Aquarium plants, fertilisers & accessories in Bangladesh - order online, pay by bKash, Nagad or bank transfer.`;

/**
 * What people type to find a shop like this one - the `keywords` tag. Google ignores it, but Bing (and through it Yahoo,
 * DuckDuckGo and ChatGPT search), Yandex and Naver still read it, so every page carries these plus its own.
 */
export const shopKeywords = (shop: PublicShop) => [
  shop.name,
  "aquarium plants Bangladesh",
  "aquarium shop Bangladesh",
  "aquarium shop Dhaka",
  "planted tank",
  "aquascaping Bangladesh",
  "aquarium fertilizer",
  "aquarium CO2",
  "aquarium light",
  "aquarium filter",
  "aquarium soil",
  "aquarium accessories BD",
];

/** A page's own keywords first, then the shop's - without repeats, at most 20. */
export const keywordsFor = (shop: PublicShop, own: string[] = []) =>
  [...new Map([...own, ...shopKeywords(shop)].map((k) => k.replace(/\s+/g, " ").trim()).filter(Boolean).map((k) => [k.toLowerCase(), k])).values()].slice(0, 20);

/**
 * Search and sharing details of a store page: its title and description, its one true address (`path`, e.g. "/faq",
 * so the same page reached another way - with tracking codes, say - isn't counted twice), and the share picture.
 * `index: false` keeps a page out of search results (cart, checkout…).
 */
export async function pageMetadata(o: { path: string; title?: string; description?: string; index?: boolean; keywords?: string[] }): Promise<Metadata> {
  const { shop } = await loadCatalog();
  const description = o.description ?? shopDescription(shop);
  const title = o.title ? `${o.title} · ${shop.name}` : `${shop.name} · Importer & Supplier of Aquarium Plants & Accessories`;
  return {
    ...(o.title ? { title: o.title } : {}),
    description,
    keywords: keywordsFor(shop, o.keywords),
    alternates: { canonical: o.path },
    ...(o.index === false ? { robots: { index: false, follow: true } } : {}),
    openGraph: { type: "website", siteName: shop.name, locale: "en_BD", url: o.path, title, description, images: [{ ...SHARE_IMAGE, alt: `${shop.name} - ${shop.tagline}` }] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE.url] },
  };
}

/**
 * The shop itself for search engines (schema.org OnlineStore + WebSite): its name, logo, contact details and Facebook
 * page, which Google uses for the shop's knowledge panel and the site name shown above results.
 */
export function shopData(shop: PublicShop) {
  const facebook = shop.site.facebook?.trim();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": `${SITE_URL}/#shop`,
        name: shop.name,
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/logo.png`,
        image: `${SITE_URL}${SHARE_IMAGE.url}`,
        description: shopDescription(shop),
        slogan: shop.tagline,
        ...(shop.email ? { email: shop.email } : {}),
        ...(shop.phone ? { telephone: shop.phone } : {}),
        address: { "@type": "PostalAddress", addressCountry: "BD", ...(shop.address ? { addressLocality: shop.address.replace(/,?\s*Bangladesh\s*$/i, "") } : {}) },
        areaServed: { "@type": "Country", name: "Bangladesh" },
        currenciesAccepted: "BDT",
        paymentAccepted: "bKash, Nagad, Bank transfer",
        hasMerchantReturnPolicy: returnPolicyData(),
        ...(facebook ? { sameAs: [facebook] } : {}),
      },
      // alternateName: other names people know the shop by, which Google may show as the site name above results
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: shop.name, alternateName: [`${shop.name} BD`, "goroundbd.com"], url: `${SITE_URL}/`, inLanguage: "en", publisher: { "@id": `${SITE_URL}/#shop` } },
    ],
  };
}
