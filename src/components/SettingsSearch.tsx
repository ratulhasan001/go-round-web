"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { SECTIONS } from "./nav";
import { Modal } from "./Modal";
import { cx, sectionAnchor } from "./ui";

/** A place in the admin panel the search can open: a page, a tab of it, and a section on it (by its title). */
interface Place {
  title: string;
  where: string; // shown under the title, e.g. "Website › Store settings"
  href: string;
  tab?: string; // the Website page's tab
  section?: string; // a SectionTitle's title: the page scrolls to it
  words?: string; // more words people may search for
}

/** The Website page's tabs (the `tab` it opens with ?tab=…). */
export type WebsiteTab = "design" | "settings" | "visitors" | "messages";
const DESIGN = {
  href: "/website",
  tab: "design",
  where: "Website › Home page design",
};
const STORE = {
  href: "/website",
  tab: "settings",
  where: "Website › Store settings",
};
const SETTINGS = { href: "/settings", where: "Settings" };
const SECURITY = {
  href: "/settings/security",
  where: "Settings › Login & security",
};

/**
 * Every setting the search knows about. A new settings section needs a line here; its `section` must be the
 * SectionTitle's title word for word (that is what the page scrolls to).
 */
const PLACES: Place[] = [
  {
    ...DESIGN,
    title: "Top of the page",
    section: "Top of the page",
    words:
      "hero big title text under the title search box shop button heading photos beside showcase featured on sale new arrivals category eyebrow",
  },
  {
    ...DESIGN,
    title: "News headlines",
    section: "News headlines",
    words: "ticker announcement red news bar scrolling",
  },
  {
    ...DESIGN,
    title: "Notices, announcements & greetings",
    section: "Notices, announcements & greetings",
    words: "notice greeting update text box eid offer button photo",
  },
  {
    ...DESIGN,
    title: "Page layout",
    section: "Page layout",
    words:
      "home page order sections move hide show switch off how it works hand-picked",
  },
  {
    ...DESIGN,
    title: "Featured categories",
    section: "Featured categories",
    words: "category tiles icons home",
  },
  {
    ...DESIGN,
    title: "Our partners",
    section: "Our partners",
    words: "partner logos brands",
  },
  {
    ...DESIGN,
    title: "Work experience",
    section: "Work experience",
    words: "companies projects logos clients",
  },
  {
    ...DESIGN,
    title: "Home page preview",
    words: "preview phone desktop look",
  },
  {
    ...STORE,
    title: "Store open / orders paused",
    section: "Store",
    words: "taking orders pause checkout close store link copy open website",
  },
  {
    ...STORE,
    title: "Contact",
    section: "Contact",
    words: "whatsapp number facebook page address opening hours time",
  },
  {
    ...STORE,
    title: "Payments",
    section: "Payments",
    words:
      "bkash nagad send money qr code bank transfer account number name branch routing swift sonali payment methods e-wallet",
  },
  {
    ...STORE,
    title: "Delivery",
    section: "Delivery",
    words:
      "courier service inside outside dhaka charge fee per kg weight eta free delivery note shipping",
  },
  {
    ...STORE,
    title: "Reviews",
    section: "Reviews",
    words:
      "customer reviews approve automatic manual add review by hand photos anonymous rating stars",
  },
  {
    ...STORE,
    title: "About us page",
    section: "About us page",
    words: "about story text",
  },
  {
    ...STORE,
    title: "FAQ page",
    section: "FAQ page",
    words: "questions answers help",
  },
  {
    href: "/website",
    tab: "visitors",
    where: "Website",
    title: "Visitors",
    words: "visitor counter views traffic today statistics",
  },
  {
    href: "/website",
    tab: "messages",
    where: "Website",
    title: "Messages",
    words: "contact us form inbox customer messages email",
  },
  {
    ...SETTINGS,
    title: "Shop profile",
    section: "Shop profile",
    words:
      "logo shop name tagline address phone email website facebook watermark receipt header",
  },
  {
    ...SETTINGS,
    title: "Receipt defaults",
    section: "Receipt defaults",
    words: "next receipt number delivery charge terms footnote",
  },
  {
    ...SETTINGS,
    title: "Additional charge rates",
    section: "Additional charge rates",
    words: "payment channel courier percent %",
  },
  {
    ...SETTINGS,
    title: "Backup & data",
    section: "Backup & data",
    words: "download backup import restore reset export json",
  },
  {
    ...SECURITY,
    title: "Password",
    section: "Password",
    words: "change admin password login",
  },
  {
    ...SECURITY,
    title: "Two-step login",
    section: "Two-step login",
    words:
      "2fa two factor authenticator app google code by email recovery codes otp",
  },
  {
    ...SECURITY,
    title: "Passkeys",
    section: "Passkeys",
    words: "fingerprint face id touch id windows hello login without password",
  },
  {
    ...SECURITY,
    title: "Logged-in devices",
    section: "Logged-in devices",
    words: "sessions log out everywhere phones computers",
  },
  {
    ...SECURITY,
    title: "Login history",
    section: "Login history",
    words: "logins activity attempts",
  },
  {
    ...SECURITY,
    title: "Security alerts",
    section: "Security alerts",
    words: "email alerts notifications new login",
  },
  {
    href: "/orders",
    where: "Orders",
    title: "Order WhatsApp messages",
    words:
      "message templates received approved shipped delivered cancelled wording",
  },
  // every section of the panel, too
  ...SECTIONS.map((s) => ({
    href: s.href,
    where: "Page",
    title: s.label,
    words: s.blurb,
  })),
];

const norm = (t: string) =>
  t
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9%]+/g, " ");

/** Places matching every word typed, best first (title matches before ones found only in the extra words). */
function find(q: string): Place[] {
  const words = norm(q).split(" ").filter(Boolean);
  if (!words.length) return PLACES.filter((p) => p.where !== "Page");
  const scored = PLACES.map((p) => {
    const title = norm(p.title);
    const all = `${title} ${norm(p.where)} ${norm(p.words ?? "")}`;
    if (!words.every((w) => all.includes(w))) return null;
    const score =
      words.filter((w) => title.includes(w)).length * 2 +
      (title.startsWith(words[0]!) ? 1 : 0);
    return { p, score };
  }).filter((x) => x !== null);
  return scored.sort((a, b) => b.score - a.score).map((x) => x.p);
}

/** Asked of the Website page: show this tab (it listens while it is open, and reads ?tab= when it opens). */
export const GOTO_TAB = "gr-goto-tab";

/** Scrolls to a section once it is on the screen (a page or tab that just opened draws it a moment later) and lights it up. */
function reveal(anchor: string) {
  let tries = 0;
  const look = () => {
    const el = document.getElementById(anchor);
    if (!el) {
      if (++tries < 40) setTimeout(look, 100);
      return;
    }
    const card = el.parentElement ?? el; // the card the section's title sits in
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    card.classList.add("settings-hit");
    setTimeout(() => card.classList.remove("settings-hit"), 2200);
  };
  look();
}

/** The "Search settings" button in the admin header, and the search box it opens (also with Ctrl+K / ⌘K or "/"). */
export function SettingsSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(() => find(q), [q]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault();
        setOpen(true);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => input.current?.focus(), 30);
    return () => clearTimeout(t);
  }, [open]);

  const go = (p: Place) => {
    setOpen(false);
    setQ("");
    setAt(0);
    const url = p.tab ? `${p.href}?tab=${p.tab}` : p.href;
    if (window.location.pathname === p.href) {
      window.history.replaceState(null, "", url);
      if (p.tab)
        window.dispatchEvent(new CustomEvent(GOTO_TAB, { detail: p.tab }));
    } else router.push(url);
    if (p.section) reveal(sectionAnchor(p.section));
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 items-center gap-2 rounded-xl px-2.5 text-[12.5px] font-semibold text-muted transition hover:bg-sea-sand/70 hover:text-ink active:scale-95"
        aria-label="Search settings"
        title="Search settings (Ctrl+K)"
      >
        <Search className="size-[18px]" />
        <span className="hidden xl:inline">Search</span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Search settings"
        subtitle="Find any setting - type a word like bKash, delivery, logo or password"
        icon={<Search className="size-4" />}
      >
        <div className="p-4 sm:p-5">
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setAt((i) =>
                  Math.max(
                    0,
                    Math.min(
                      results.length - 1,
                      i + (e.key === "ArrowDown" ? 1 : -1),
                    ),
                  ),
                );
              } else if (e.key === "Enter" && results[at]) {
                e.preventDefault();
                go(results[at]);
              }
            }}
            placeholder="Search settings…"
            aria-label="Search settings"
            className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] outline-none focus:border-aqua-deep focus:ring-2 focus:ring-aqua-deep/20"
          />
          <ul
            className="mt-3 flex max-h-[55vh] flex-col gap-1 overflow-y-auto"
            role="listbox"
            aria-label="Settings found"
          >
            {results.map((p, i) => (
              <li
                key={`${p.href}|${p.tab ?? ""}|${p.title}`}
                role="option"
                aria-selected={i === at}
              >
                <button
                  type="button"
                  onMouseEnter={() => setAt(i)}
                  onClick={() => go(p)}
                  className={cx(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition",
                    i === at ? "bg-soft" : "hover:bg-canvas",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-bold text-ink">
                      {p.title}
                    </span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {p.where}
                    </span>
                  </span>
                  {i === at && (
                    <CornerDownLeft className="size-4 shrink-0 text-muted" />
                  )}
                </button>
              </li>
            ))}
            {!results.length && (
              <li className="px-3 py-6 text-center text-[14px] text-muted">
                Nothing found for “{q}”. Try another word.
              </li>
            )}
          </ul>
        </div>
      </Modal>
    </>
  );
}
