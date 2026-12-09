import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, CreditCard, FileText, Mail, MapPin, Phone, RotateCcw, ShieldCheck } from "lucide-react";
import { POLICIES } from "@/lib/policies";
import { prettyPhone, waLink, type Links, type PublicShop } from "@/lib/site";
import { Grass } from "./Art";
import { FacebookIcon, WhatsAppIcon } from "./Icons";

const linkCls = "transition hover:text-sea-teal";

const POLICY_ICON = { "privacy-policy": ShieldCheck, "terms-and-conditions": FileText, "return-policy": RotateCcw, "payment-policy": CreditCard } as const;

/** The real logos, as on checkout. */
const PAY_LOGOS = [
  ["bKash", "/pay/bkash.webp"],
  ["Nagad", "/pay/nagad.svg"],
  ["BRAC Bank", "/pay/brac-bank.webp"],
  ["Sonali Bank", "/pay/sonali-bank.webp"],
] as const;

function LinkList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="store-eyebrow">{title}</h2>
      <ul className="mt-4 grid gap-2.5 text-[14.5px] font-semibold text-sea-body">
        {items.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group inline-flex items-center transition hover:text-sea-teal">
              <span className="h-px w-0 bg-sea-leaf transition-all duration-300 group-hover:mr-1.5 group-hover:w-3" />
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A contact line: an icon on a glassy tile, then the detail. */
function ContactRow({ icon, children, href, external }: { icon: React.ReactNode; children: React.ReactNode; href?: string; external?: boolean }) {
  const inner = (
    <>
      <span className="mt-0.5 shrink-0 text-sea-ink">{icon}</span>
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </>
  );
  return (
    <li>
      {href ? (
        <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={`group flex items-start gap-2.5 ${linkCls}`}>
          {inner}
        </a>
      ) : (
        <span className="group flex items-start gap-2.5">{inner}</span>
      )}
    </li>
  );
}

/**
 * The store footer (light paper, as always): a "need help?" WhatsApp card, then the brand (with where to
 * follow us), two short link lists (Shop, Help), the policies and the contact details, then a strip with how to pay (the logos in one
 * row) and a bottom line with the policies and the credit. Phones: brand, then Shop and Help side by side, then contact.
 */
export function Footer({ shop, links }: { shop: PublicShop; links: Links }) {
  const s = shop.site;
  const shopLinks = [
    { href: links.store(), label: "Home" },
    { href: links.store("/products"), label: "Shop" },
    { href: links.store("/wholesale"), label: "Wholesale" },
    { href: links.store("/reviews"), label: "Customer reviews" },
    { href: links.store("/about"), label: "About us" },
  ];
  const helpLinks = [
    { href: links.nav.find((l) => l.label === "Order status")?.href ?? links.verify(), label: "Order status" },
    { href: links.verify(), label: "Verify purchase or staff" },
    { href: links.store("/faq"), label: "FAQ" },
    { href: links.store("/contact"), label: "Contact us" },
  ];
  const round = "grid size-10 place-items-center rounded-full bg-white ring-1 ring-sea-line transition hover:-translate-y-0.5 hover:ring-sea-ink/30";

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-sea-line bg-sea-paper">
      <Grass blades={90} seed={21} height={110} still className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full opacity-40" />

      {/* need help? */}
      <div className="relative mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <div className="flex flex-col gap-5 rounded-[28px] bg-white p-6 shadow-[0_18px_40px_-30px_rgba(17,58,45,0.5)] ring-1 ring-sea-line sm:p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="store-eyebrow">Need a hand?</p>
            <p className="mt-2 font-serif text-[24px] leading-tight sm:text-[28px]">
              Not sure which plants suit your <em className="text-sea-teal">tank</em>? Ask us.
            </p>
            <p className="mt-1.5 text-[14px] text-sea-body">We reply on WhatsApp as soon as we can - help picking plants, lights, CO2 or fertiliser.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <a
              href={waLink(s.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-sea-ink px-5 text-[14.5px] font-extrabold text-white shadow-[0_12px_28px_-14px_rgba(17,58,45,0.8)] transition hover:-translate-y-0.5 hover:bg-sea-moss"
            >
              <WhatsAppIcon className="size-5 text-wa" /> Chat on WhatsApp
            </a>
            <Link href={links.store("/products")} className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-extrabold text-sea-ink ring-1 ring-sea-line transition hover:ring-sea-ink/30">
              Visit the shop <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>

      <div className="relative mx-auto grid max-w-6xl grid-cols-2 gap-x-6 md:grid-cols-4 gap-y-10 px-4 pb-10 pt-12 sm:px-6 xl:grid-cols-[1.3fr_0.8fr_1fr_1.15fr_1.3fr] xl:gap-x-8">
        {/* brand */}
        <div className="col-span-2 md:col-span-4 xl:col-span-1">
          <div className="flex items-center gap-3">
            {shop.logo && (
              // eslint-disable-next-line @next/next/no-img-element -- shop logo
              <img src={shop.logo} alt={`${shop.name} logo`} className="size-12 rounded-full object-contain" />
            )}
            <span className="font-serif text-[27px] font-bold">{shop.name}</span>
          </div>
          <p className="mt-4 max-w-[17rem] font-serif text-[18px] leading-snug">
            Witness the <em className="text-sea-teal">Underwater World</em> Through Us
          </p>
          <p className="mt-2 text-[13px] font-semibold text-sea-muted">Importer &amp; supplier of aquarium plants &amp; accessories</p>
          <div className="mt-5 flex items-center gap-2">
            <a href={waLink(s.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={round}>
              <WhatsAppIcon className="size-[18px] text-wa" />
            </a>
            {s.facebook && (
              <a href={s.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={round}>
                <FacebookIcon className="size-[18px] text-[#1877F2]" />
              </a>
            )}
            {shop.email && (
              <a href={`mailto:${shop.email}`} aria-label="Email" className={round}>
                <Mail className="size-[18px] text-sea-ink" />
              </a>
            )}
          </div>
        </div>

        <LinkList title="Shop" items={shopLinks} />
        <LinkList title="Help" items={helpLinks} />

        {/* the policies: plain links like Shop and Help, each with a small icon so they are easy to spot */}
        <div className="col-span-2 sm:col-span-1">
          <h2 className="store-eyebrow">Policies</h2>
          <ul className="mt-4 grid gap-2.5 text-[14.5px] font-semibold text-sea-body">
            {POLICIES.map((p) => {
              const Icon = POLICY_ICON[p.slug];
              return (
                <li key={p.slug}>
                  <Link href={links.store(`/${p.slug}`)} className="group inline-flex items-center gap-2 whitespace-nowrap transition hover:text-sea-teal">
                    <Icon className="size-4 shrink-0 text-sea-teal" />
                    {p.short}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* contact */}
        <div className="col-span-2 sm:col-span-1">
          <h2 className="store-eyebrow">Get in touch</h2>
          <ul className="mt-4 grid gap-2.5 text-[14.5px] font-semibold text-sea-body">
            <ContactRow icon={<WhatsAppIcon className="size-[17px] text-wa" />} href={waLink(s.whatsapp)} external>
              {prettyPhone(s.whatsapp)}
            </ContactRow>
            {shop.phone && shop.phone !== s.whatsapp && (
              <ContactRow icon={<Phone className="size-[17px]" />} href={`tel:${shop.phone.replace(/[^\d+]/g, "")}`}>
                {shop.phone}
              </ContactRow>
            )}
            {shop.email && (
              <ContactRow icon={<Mail className="size-[17px]" />} href={`mailto:${shop.email}`}>
                {shop.email}
              </ContactRow>
            )}
            {s.address.trim() && <ContactRow icon={<MapPin className="size-[17px]" />}>{s.address}</ContactRow>}
            {s.openingHours.trim() && (
              <ContactRow icon={<Clock className="size-[17px]" />}>
                <span className="whitespace-pre-line font-medium">{s.openingHours.trim()}</span>
              </ContactRow>
            )}
          </ul>
        </div>
      </div>

      {/* how to pay: the logos in one row */}
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 border-y border-sea-line py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
            <span className="store-eyebrow">We accept</span>
            <div className="flex flex-nowrap gap-2">
              {PAY_LOGOS.map(([name, src]) => (
                <span key={name} className="relative h-9 w-[3.9rem] shrink-0 rounded-xl bg-white ring-1 ring-sea-line transition hover:-translate-y-0.5 sm:h-10 sm:w-[4.5rem]" title={name}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed logo */}
                  <img src={src} alt={name} className="absolute inset-1.5 size-[calc(100%-0.75rem)] object-contain" />
                </span>
              ))}
            </div>
          </div>
          <p className="flex items-center gap-2 text-[12.5px] font-semibold text-sea-muted">
            <ShieldCheck className="size-4 shrink-0 text-sea-leaf" /> Every payment is checked by hand before your order is approved
          </p>
        </div>
      </div>

      {/* bottom line: copyright, then the credit */}
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 pb-20 pt-5 text-center text-[12.5px] font-semibold text-sea-ink/80 sm:px-6 lg:flex-row lg:justify-between lg:text-left">
        <p>
          © {new Date().getFullYear()} {shop.name}. All rights reserved.
        </p>
        <p className="font-medium text-sea-ink/70">
          Developed by{" "}
          <a href="https://ratulhasan.dev" target="_blank" rel="noopener" className="inline-flex items-center gap-0.5 font-semibold underline-offset-2 hover:text-sea-ink hover:underline">
            Ratul Hasan <ArrowUpRight className="size-3" />
          </a>
          {" · "}Website issues?{" "}
          <a href="mailto:ratul@ratulhasan.dev" className="font-semibold underline-offset-2 hover:text-sea-ink hover:underline">
            ratul@ratulhasan.dev
          </a>
        </p>
      </div>
    </footer>
  );
}
