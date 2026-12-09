"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeHelp, ChevronRight, House, Info, Megaphone, MessageCircle, PackageSearch, Search, ShoppingBag, Store, UserRound, Warehouse, X, type LucideIcon } from "lucide-react";
import { exploreLinks, policyLinks, waLink } from "@/lib/site";
import { useShop } from "./StoreContext";
import { FOCUS_SEARCH } from "./SearchSuggest";
import { FacebookIcon, WhatsAppIcon } from "./Icons";
import { Grass } from "./Art";
import { cx } from "./ui";

const isOn = (path: string, href: string, home: string) => (href === home ? path === href : path === href.split("?")[0] || path.startsWith(href + "/"));

/** An icon for each main menu link (the phone menu shows them). */
const NAV_ICON: Record<string, LucideIcon> = {
  Home: House,
  Shop: Store,
  Wholesale: Warehouse,
  "Order status": PackageSearch,
  "About us": Info,
  "Contact us": MessageCircle,
  FAQ: BadgeHelp,
};

const plainClick = (e: React.MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

/**
 * The store's navbar: a floating glass capsule. On a laptop the main links sit in a segmented track, with an ink pill
 * gliding to the page you are on (and a lighter one following the mouse); once the page scrolls, the capsule frosts over
 * and a thin leaf-to-teal line along its bottom shows how far down you are. Phones get a slide-in menu with icons.
 * Its height stays 64px (72px from sm), because the shop's filter bar sticks right under it.
 */
export function Header() {
  const { shop, count, ready, links, openCart } = useShop();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(0);
  const progress = useRef<HTMLSpanElement>(null);
  const home = links.store();
  const current = links.nav.findIndex((l) => isOn(path, l.href, home));

  useEffect(() => {
    let frame = 0;
    const on = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 8);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.current?.style.setProperty("--p", String(max > 0 ? Math.min(1, y / max) : 0));
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [path]);
  useEffect(() => setOpen(false), [path]); // eslint-disable-line react-hooks/set-state-in-effect -- close the menu after navigating
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return () => void (document.body.style.overflow = "");
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  useEffect(() => {
    if (ready && count) setBump((b) => b + 1); // eslint-disable-line react-hooks/set-state-in-effect -- replay the badge pop when the count changes
  }, [count, ready]);

  const iconBtn = "relative grid size-9 place-items-center rounded-full text-sea-ink transition hover:bg-sea-paper hover:ring-1 hover:ring-sea-line active:scale-95 min-[400px]:size-10 sm:size-11";

  return (
    <>
      <NewsTicker text={shop.site.announcement} />
      <header className="sticky top-0 z-40 h-16 px-2 pt-2 sm:h-[72px] sm:px-4">
        <div
          className={cx(
            "relative mx-auto flex h-14 max-w-6xl items-center gap-2 rounded-full pl-2 pr-1.5 transition-[background-color,box-shadow,max-width] duration-500 ease-out sm:h-16 sm:gap-3 sm:pl-2.5 sm:pr-2",
            scrolled
              ? "bg-white/80 shadow-[0_18px_40px_-24px_rgba(17,58,45,0.55),0_0_0_1px_rgba(17,58,45,0.08)] backdrop-blur-xl backdrop-saturate-150 xl:max-w-[1100px]"
              : "bg-white shadow-[0_10px_30px_-26px_rgba(17,58,45,0.6),0_0_0_1px_rgba(17,58,45,0.07)]",
          )}
        >
          <Link href={home} className="group flex min-w-0 items-center gap-2 rounded-full pr-1 sm:gap-2.5 sm:pr-2" aria-label={`${shop.name} home`}>
            {shop.logo && (
              <span className="relative shrink-0">
                <span className="absolute -inset-1 rounded-full bg-[conic-gradient(from_120deg,var(--color-sea-sprout),var(--color-sea-teal),var(--color-sea-leaf),var(--color-sea-sprout))] opacity-0 blur-[3px] transition-opacity duration-500 group-hover:opacity-70" />
                {/* eslint-disable-next-line @next/next/no-img-element -- shop logo */}
                <img src={shop.logo} alt={`${shop.name} logo`} className="relative size-9 rounded-full bg-white object-contain ring-2 ring-white transition-transform duration-500 group-hover:rotate-[-8deg] min-[400px]:size-10 sm:size-11" />
              </span>
            )}
            <span className="truncate font-serif text-[19px] font-bold leading-none tracking-tight text-sea-ink sm:text-[23px]">{shop.name}</span>
          </Link>

          <NavTrack items={links.nav} current={current} />

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1 lg:ml-0">
            <Link
              href={links.store("/products")}
              className="nav-cta group relative mr-0.5 inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-full bg-[linear-gradient(135deg,var(--color-sea-moss),var(--color-sea-ink)_60%)] px-3 text-[13.5px] font-extrabold text-white shadow-[0_10px_22px_-12px_rgba(17,58,45,0.9),inset_0_1px_0_rgba(255,255,255,0.18)] transition active:scale-95 max-[330px]:hidden sm:mr-1 sm:h-11 sm:px-5 sm:text-[14px]"
            >
              <Store className="size-[17px] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 max-[380px]:hidden" /> Shop
            </Link>
            <Link
              href={links.store("/products")}
              onClick={(e) => {
                if (!plainClick(e)) return; // opening it in a new tab
                // the products page focuses its search box once it's open; already there, focus it now
                if (path === links.store("/products").split("?")[0]) {
                  e.preventDefault();
                  window.dispatchEvent(new Event(FOCUS_SEARCH));
                } else
                  try {
                    sessionStorage.setItem(FOCUS_SEARCH, "1");
                  } catch {
                    /* private mode: the page still opens */
                  }
              }}
              className={iconBtn}
              aria-label="Search products"
            >
              <Search className="size-[20px]" />
            </Link>
            {/* on small phones "My account" is in the menu, so the shop's name has room */}
            <Link href={links.store("/account")} className={cx(iconBtn, "max-[420px]:hidden")} aria-label="My account">
              <UserRound className="size-[20px]" />
            </Link>
            <Link
              href={links.store("/cart")}
              onClick={(e) => {
                if (!plainClick(e)) return; // opening it in a new tab
                e.preventDefault();
                openCart(); // the cart slides in from the right instead of opening its own page
              }}
              aria-haspopup="dialog"
              data-no-door // opens the cart panel, not a page
              className={cx(iconBtn, ready && count > 0 && "bg-sea-teal-soft hover:bg-sea-teal-soft")}
              aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
            >
              <ShoppingBag className="size-[20px]" />
              {ready && count > 0 && (
                <span key={bump} className="sea-pop absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-sea-teal),#2a9bc9)] px-1 text-[11px] font-extrabold text-white ring-2 ring-white">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Link>
            <button onClick={() => setOpen(true)} className={cx(iconBtn, "group lg:hidden")} aria-label="Open menu" aria-expanded={open}>
              <span className="flex w-[19px] flex-col items-end gap-[5px]" aria-hidden>
                <span className="h-[2.2px] w-full rounded-full bg-current" />
                <span className="h-[2.2px] w-3/4 rounded-full bg-current transition-all duration-300 group-hover:w-full" />
                <span className="h-[2.2px] w-1/2 rounded-full bg-current transition-all duration-300 group-hover:w-full" />
              </span>
            </button>
          </div>

          {/* how far down the page you are */}
          <span className={cx("pointer-events-none absolute inset-x-6 bottom-0 h-[2px] overflow-hidden rounded-full transition-opacity duration-500", scrolled ? "opacity-100" : "opacity-0")} aria-hidden>
            <span ref={progress} className="block h-full origin-left scale-x-[var(--p,0)] rounded-full bg-[linear-gradient(90deg,var(--color-sea-leaf),var(--color-sea-sprout),var(--color-sea-teal))]" />
          </span>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="sea-fade-in absolute inset-0 bg-sea-ink/35 backdrop-blur-[3px]" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="sea-drawer-in absolute inset-y-2 right-2 flex w-[min(88vw,380px)] flex-col overflow-hidden rounded-[30px] bg-white shadow-2xl ring-1 ring-sea-ink/5">
            <div className="relative overflow-hidden border-b border-sea-line/70 bg-[linear-gradient(180deg,#ffffff,var(--color-sea-paper))] px-5 pb-5 pt-4 text-sea-ink">
              <div className="flex items-center justify-between">
                <span className="flex min-w-0 items-center gap-2.5">
                  {shop.logo && (
                    // eslint-disable-next-line @next/next/no-img-element -- shop logo
                    <img src={shop.logo} alt={`${shop.name} logo`} className="size-10 shrink-0 rounded-full bg-white object-contain ring-1 ring-sea-line" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-serif text-[20px] font-bold leading-tight">{shop.name}</span>
                    {shop.tagline && <span className="block truncate text-[11.5px] font-semibold text-sea-muted">{shop.tagline}</span>}
                  </span>
                </span>
                <button onClick={() => setOpen(false)} className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-sea-ink ring-1 ring-sea-line transition hover:ring-sea-ink/30" aria-label="Close menu">
                  <X className="size-5" />
                </button>
              </div>
              <Link href={links.store("/products")} className="mt-4 flex h-12 items-center justify-between rounded-full bg-white px-4 text-[14.5px] font-semibold text-sea-muted ring-1 ring-sea-line transition hover:ring-sea-ink/30">
                <span className="flex items-center gap-2.5">
                  <Search className="size-[18px] text-sea-ink" /> Search plants, CO2, lights…
                </span>
                <ChevronRight className="size-4 text-sea-muted/60" />
              </Link>
              <Grass blades={36} seed={5} height={46} still className="pointer-events-none absolute -bottom-1 right-0 w-48 opacity-20" />
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-3">
              <nav className="flex flex-col gap-0.5" aria-label="Main">
                {[...links.nav, { href: links.store("/account"), label: "My account" }].map((l, i) => {
                  const on = i === current;
                  const Icon = NAV_ICON[l.label] ?? UserRound;
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      aria-current={on ? "page" : undefined}
                      className={cx("sea-sheet-in group flex items-center gap-3 rounded-2xl px-2.5 py-2 transition", on ? "bg-sea-teal-soft" : "hover:bg-sea-paper")}
                      style={{ animationDelay: `${70 + i * 35}ms` }}
                    >
                      <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl transition", on ? "bg-sea-ink text-white shadow-[0_8px_16px_-10px_rgba(17,58,45,0.9)]" : "bg-sea-paper text-sea-ink ring-1 ring-sea-line/70 group-hover:bg-white")}>
                        <Icon className="size-[19px]" />
                      </span>
                      <span className={cx("flex-1 text-[16.5px] font-bold", on ? "text-sea-teal" : "text-sea-ink")}>{l.label}</span>
                      <ChevronRight className={cx("size-4 transition-transform group-hover:translate-x-0.5", on ? "text-sea-teal" : "text-sea-muted/60")} />
                    </Link>
                  );
                })}
              </nav>
              {[
                { label: "Explore", list: exploreLinks(links) },
                { label: "Policies", list: policyLinks(links) },
              ].map((g) => (
                <nav key={g.label} className="mt-4 px-1" aria-label={g.label}>
                  <span className="store-eyebrow px-1.5">{g.label}</span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {g.list.map((l) => (
                      <Link key={l.href} href={l.href} className="rounded-full bg-sea-paper px-3.5 py-2 text-[13.5px] font-semibold text-sea-body ring-1 ring-sea-line/70 transition hover:bg-white hover:text-sea-ink hover:ring-sea-ink/25">
                        {l.label}
                      </Link>
                    ))}
                  </div>
                </nav>
              ))}
            </div>

            <div className="flex gap-2 border-t border-sea-line/70 bg-sea-paper/60 p-3">
              <a href={waLink(shop.site.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-sea-ink text-[14.5px] font-bold text-white transition hover:bg-sea-moss">
                <WhatsAppIcon className="size-5 text-wa" /> Chat on WhatsApp
              </a>
              {shop.site.facebook && (
                <a href={shop.site.facebook} target="_blank" rel="noopener noreferrer" className="grid size-12 place-items-center rounded-2xl bg-white text-sea-ink ring-1 ring-sea-line transition hover:ring-sea-ink/30" aria-label="Facebook">
                  <FacebookIcon className="size-5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * The laptop menu: links in a soft track, an ink pill gliding under the page you are on, and a lighter pill
 * following the mouse. Before the first measure (and without JS) the current link still shows as selected.
 */
function NavTrack({ items, current }: { items: { href: string; label: string }[]; current: number }) {
  const track = useRef<HTMLElement>(null);
  const refs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [rects, setRects] = useState<{ left: number; width: number }[]>([]);
  const [hover, setHover] = useState(-1);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setRects(refs.current.map((a) => (a ? { left: a.offsetLeft, width: a.offsetWidth } : { left: 0, width: 0 })));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [items]);

  const pill = (i: number) => (rects[i] ? { transform: `translateX(${rects[i].left}px)`, width: rects[i].width } : undefined);
  const measured = rects.length > 0;
  return (
    <nav ref={track} className="relative mx-auto hidden items-center rounded-full bg-sea-paper p-1 ring-1 ring-sea-line/60 lg:flex" aria-label="Main" onMouseLeave={() => setHover(-1)}>
      <span
        className={cx("absolute left-0 top-1 h-[calc(100%-0.5rem)] rounded-full bg-white shadow-[0_2px_8px_-3px_rgba(17,58,45,0.3)] ring-1 ring-sea-line/60 transition-[transform,width,opacity] duration-300 ease-out", hover >= 0 && hover !== current ? "opacity-100" : "opacity-0")}
        style={pill(hover >= 0 ? hover : Math.max(current, 0))}
        aria-hidden
      />
      {current >= 0 && measured && (
        <span
          className="absolute left-0 top-1 h-[calc(100%-0.5rem)] rounded-full bg-[linear-gradient(135deg,var(--color-sea-moss),var(--color-sea-ink))] shadow-[0_8px_18px_-10px_rgba(17,58,45,0.95)] transition-[transform,width] duration-500 ease-[cubic-bezier(0.34,1.3,0.5,1)]"
          style={pill(current)}
          aria-hidden
        />
      )}
      {items.map((l, i) => (
        <Link
          key={l.href}
          ref={(a) => void (refs.current[i] = a)}
          href={l.href}
          onMouseEnter={() => setHover(i)}
          onFocus={() => setHover(i)}
          aria-current={i === current ? "page" : undefined}
          className={cx(
            "relative z-10 whitespace-nowrap rounded-full px-3 py-2 text-[13.5px] font-bold transition-colors duration-300 xl:px-3.5 xl:text-[14px]",
            i === current ? cx("text-white", !measured && "bg-sea-ink") : "text-sea-body hover:text-sea-ink",
          )}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The shop's notice: important updates scrolling along the top of every page, one headline per line. A deep red band
 * with a "Live" label (a pulsing dot), headlines split by a small diamond, soft fading edges; hovering pauses it.
 */
function NewsTicker({ text }: { text: string }) {
  const items = text
    .split(/\n+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (!items.length) return null;
  const line = (hidden?: boolean) => (
    <span className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <span key={i} className="flex items-center whitespace-nowrap">
          <span className="px-5 sm:px-7">{t}</span>
          <span className="size-1.5 rotate-45 rounded-[1.5px] bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]" />
        </span>
      ))}
    </span>
  );
  return (
    <div
      className="news-band relative flex h-9 items-stretch overflow-hidden bg-[linear-gradient(90deg,#9f1239,#dc2626_45%,#b91c1c)] text-[12.5px] font-bold text-white sm:h-10 sm:text-[13.5px]"
      role="region"
      aria-label="News"
    >
      <span className="relative z-10 flex shrink-0 items-center gap-2 bg-[#7f1d1d]/55 pl-3 pr-3.5 text-[11px] font-extrabold uppercase tracking-[0.16em] shadow-[8px_0_16px_-6px_rgba(127,29,29,0.8)] backdrop-blur-sm sm:pl-4 sm:pr-4">
        <span className="relative flex size-2" aria-hidden>
          <span className="absolute inset-0 animate-ping rounded-full bg-white/80" />
          <span className="relative size-2 rounded-full bg-white" />
        </span>
        <Megaphone className="size-3.5 -rotate-12" />
        <span className="max-[400px]:hidden">News</span>
      </span>
      <div className="sea-ticker relative flex min-w-0 flex-1 items-center overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_28px,#000_calc(100%-40px),transparent)]">
        <div className="sea-ticker-track flex w-max drop-shadow-[0_1px_0_rgba(127,29,29,0.35)]" style={{ "--ticker": `${Math.max(18, items.join(" ").length * 0.28)}s` } as React.CSSProperties}>
          {line()}
          {line(true)}
        </div>
      </div>
    </div>
  );
}
