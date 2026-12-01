"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { PAY_CHARGE_PCT, bankFor, payOn, prettyPhone, tk, waLink, type PublicShop } from "@/lib/site";
import { BANK_METHODS, WALLET_METHODS, isWallet, type OrderPayMethod, type SiteSettings } from "@/lib/types";
import { WhatsAppIcon } from "./Icons";
import { cx } from "./ui";

export function CopyText({ text, label }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      // one width whether it says Copy or Copied, so the buttons stay in line; just the icon on a phone
      className="inline-flex size-8 items-center justify-center gap-1.5 rounded-full bg-white text-[12.5px] font-bold text-sea-ink ring-1 ring-sea-line transition hover:ring-sea-ink/30 sm:h-8 sm:w-[5.5rem]"
      aria-label={`Copy ${label ?? text}`}
      title={done ? "Copied" : `Copy ${label ?? ""}`.trim()}
    >
      {done ? <Check className="size-3.5 text-sea-leaf" /> : <Copy className="size-3.5" />}
      <span className="hidden sm:inline">{done ? "Copied" : "Copy"}</span>
    </button>
  );
}

/** copy: a number (copied without spaces / dashes, +880 as 0) or "text" (copied as it is, e.g. a name). */
function Row({ k, v, copy }: { k: string; v?: string; copy?: boolean | "text" }) {
  if (!v) return null;
  return (
    // label | value | a Copy slot every row keeps (empty or not), so the values and the Copy buttons each line up
    <div className="grid grid-cols-[auto_1fr_2rem] items-center gap-x-2.5 py-2 sm:grid-cols-[auto_1fr_5.5rem]">
      <span className="whitespace-nowrap text-[13px] font-semibold text-sea-muted">{k}</span>
      <span className="min-w-0 text-right text-[14.5px] font-extrabold [overflow-wrap:anywhere]">{v}</span>
      <span className="flex justify-end">{copy && <CopyText text={copy === "text" ? v.trim() : v.replace(/^\+880 /, "0").replace(/[-\s]/g, "")} label={k} />}</span>
    </div>
  );
}

/** The real logos (public/pay/), cropped to the mark. "Bank Transfer" is from older orders: the BRAC Bank account. */
const LOGO: Record<OrderPayMethod, string> = {
  bKash: "/pay/bkash.webp",
  Nagad: "/pay/nagad.svg",
  "BRAC Bank": "/pay/brac-bank.webp",
  "Sonali Bank": "/pay/sonali-bank.webp",
  "Bank Transfer": "/pay/brac-bank.webp",
};

/** A payment method's logo on a white tile. */
export function PayLogo({ method, className }: { method: OrderPayMethod; className?: string }) {
  return (
    <span className={cx("relative shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-sea-line", className ?? "h-10 w-16")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed logo */}
      <img src={LOGO[method]} alt="" className="absolute inset-1 size-[calc(100%-0.5rem)] object-contain" />
    </span>
  );
}

export const PAY_OFF_TEXT = "Sorry, not available at this moment";

/** The first way to pay the shop has switched on (bKash when all are off: the server then turns the order down). */
export const firstPayOn = (s: SiteSettings): OrderPayMethod => [...WALLET_METHODS, ...BANK_METHODS].find((m) => payOn(s, m)) ?? "bKash";

/**
 * How the customer pays: internet banking (bKash, Nagad) or bank transfer (BRAC Bank, Sonali Bank), then which one.
 * A method the shop switched off stays listed, greyed out, saying it is not available - it can't be picked.
 */
export function PayMethodPicker({ site, value, onChange, name = "method" }: { site: SiteSettings; value: OrderPayMethod; onChange: (m: OrderPayMethod) => void; name?: string }) {
  const wallet = isWallet(value);
  const on = (m: OrderPayMethod) => payOn(site, m);
  const groups = [
    { on: wallet, label: "Internet banking", hint: `bKash or Nagad · send money · +${PAY_CHARGE_PCT}% charge`, list: WALLET_METHODS },
    { on: !wallet, label: "Bank transfer", hint: "BRAC Bank or Sonali Bank", list: BANK_METHODS },
  ].map((g) => ({ ...g, open: g.list.filter(on) as OrderPayMethod[] }));
  const chosen = value === "Bank Transfer" ? "BRAC Bank" : value;
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="How to pay">
        {groups.map((g) => {
          const off = !g.open.length;
          return (
            <label
              key={g.label}
              className={cx(
                "flex items-center gap-3 rounded-2xl border bg-white p-4 transition",
                off ? "cursor-not-allowed border-sea-line opacity-60" : "cursor-pointer",
                !off && (g.on ? "border-sea-ink ring-2 ring-sea-ink/10" : "border-sea-line hover:border-sea-ink/30"),
              )}
            >
              <input type="radio" name={`${name}-group`} checked={g.on} disabled={off} onChange={() => !g.on && !off && onChange(g.open[0])} className="sr-only" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-extrabold">{g.label}</span>
                <span className={cx("block text-[12.5px]", off ? "font-semibold text-red-600" : "text-sea-muted")}>{off ? PAY_OFF_TEXT : g.hint}</span>
                <span className="mt-2 flex gap-1.5">
                  {g.list.map((m) => (
                    <PayLogo key={m} method={m} className={cx("h-9 w-[4.5rem]", !on(m) && "grayscale")} />
                  ))}
                </span>
              </span>
              <span className={cx("size-5 shrink-0 rounded-full border-2", g.on && !off ? "border-[6px] border-sea-ink" : "border-sea-line")} />
            </label>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={wallet ? "Internet banking" : "Bank"}>
        {(wallet ? WALLET_METHODS : BANK_METHODS).map((m) => {
          const off = !on(m);
          return (
            <label
              key={m}
              className={cx(
                "flex items-center gap-2.5 rounded-2xl border bg-white p-2.5 pr-3 transition",
                off ? "cursor-not-allowed border-sea-line opacity-60" : "cursor-pointer",
                !off && (chosen === m ? "border-sea-ink ring-2 ring-sea-ink/10" : "border-sea-line hover:border-sea-ink/30"),
              )}
            >
              <input type="radio" name={name} value={m} checked={chosen === m} disabled={off} onChange={() => onChange(m)} className="sr-only" />
              <PayLogo method={m} className={cx("h-10 w-16 sm:w-20", off && "grayscale")} />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[14px] font-extrabold">{m}</span>
                {off && <span className="block text-[11.5px] font-semibold text-red-600">{PAY_OFF_TEXT}</span>}
              </span>
              <span className={cx("size-4 shrink-0 rounded-full border-2", chosen === m && !off ? "border-[5px] border-sea-ink" : "border-sea-line")} />
            </label>
          );
        })}
      </div>
    </div>
  );
}

/** A QR code to scan, shown large so it scans straight off the screen. */
function Qr({ src, alt, caption, tone, small }: { src: string; alt: string; caption: React.ReactNode; tone: string; small?: boolean }) {
  return (
    <figure className={cx("mx-auto w-full", small ? "max-w-[220px]" : "max-w-[340px]")}>
      <div className={cx("overflow-hidden rounded-2xl bg-white p-2 ring-1", tone)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the shop's QR code */}
        <img src={src} alt={alt} className="w-full object-contain" />
      </div>
      <figcaption className="mt-2 flex items-center justify-center gap-2 text-[12.5px] font-bold">{caption}</figcaption>
    </figure>
  );
}

const WALLET_TONE = {
  bKash: { box: "bg-[#fdf0f5] ring-[#e2136e]/15", text: "text-[#b0105a]", line: "divide-[#e2136e]/10", qr: "ring-[#e2136e]/20" },
  Nagad: { box: "bg-[#fff4ec] ring-[#f7941d]/25", text: "text-[#d2361c]", line: "divide-[#f7941d]/15", qr: "ring-[#f7941d]/25" },
};

/** How to pay: the bKash / Nagad number (send money) or the bank account, and the amount. */
export function PaymentInfo({ shop, method, amount, code }: { shop: PublicShop; method: OrderPayMethod; amount: number; code?: string }) {
  const { bkash, whatsapp } = shop.site;
  // switched off by the shop: no number, account or QR - just that it isn't available now
  if (!payOn(shop.site, method))
    return (
      <div className="rounded-2xl bg-red-50 p-4 ring-1 ring-red-100">
        <p className="flex items-center gap-2.5 text-[14px] font-extrabold text-red-700">
          <PayLogo method={method} className="h-9 w-14 grayscale" /> {method === "Bank Transfer" ? "BRAC Bank" : method}
        </p>
        <p className="mt-2 text-[13.5px] font-semibold leading-relaxed text-red-700">{PAY_OFF_TEXT}. Please choose another way to pay.</p>
      </div>
    );
  if (method === "bKash" || method === "Nagad") {
    const t = WALLET_TONE[method];
    // bKash and Nagad take money on the same number, by send money; each has its own QR code
    const qr = (method === "bKash" ? bkash.qr : bkash.nagadQr)?.trim();
    return (
      <div className={cx("@container rounded-2xl p-4 ring-1", t.box)}>
        <p className={cx("flex items-center gap-2.5 text-[14px] font-extrabold", t.text)}>
          <PayLogo method={method} className="h-9 w-14" /> Send money with {method}
        </p>
        <div className={qr ? "mt-4 grid gap-4 @2xl:grid-cols-[300px_minmax(0,1fr)] @2xl:items-center" : undefined}>
          {qr && (
            <Qr
              src={qr}
              alt={`${method} QR code for ${prettyPhone(bkash.number)}`}
              tone={t.qr}
              caption={
                <span className={cx("flex items-center gap-2", t.text)}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- the Bangla QR mark (public/pay/bangla-qr.webp) */}
                  <img src="/pay/bangla-qr.webp" alt="Bangla QR" width={33} height={40} className="h-10 w-auto" />
                  Scan to pay
                </span>
              }
            />
          )}
          <div className={cx("mt-1 divide-y", t.line)}>
            <Row k={`${method} number`} v={prettyPhone(bkash.number)} copy />
            <Row k={`Amount (with ${PAY_CHARGE_PCT}% charge)`} v={tk(amount)} />
            {code && <Row k="Reference" v={code} copy />}
          </div>
        </div>
        <p className="mt-2 text-[12.5px] leading-relaxed text-sea-body">
          {qr ? "Scan the QR code or send money to the number above. " : "Send money to the number above. "}After paying, type the transaction ID (TrxID) from the {method} message below.
        </p>
      </div>
    );
  }

  const bank = bankFor(shop.site, method);
  const name = method === "Sonali Bank" ? "Sonali Bank" : "BRAC Bank";
  const sonali = method === "Sonali Bank";
  const qr = bank.qr?.trim();
  return (
    <div className="@container rounded-2xl bg-sea-teal-soft p-4 ring-1 ring-sea-teal/15">
      <p className="flex items-center gap-2.5 text-[14px] font-extrabold text-sea-teal">
        <PayLogo method={method} className="h-9 w-16" /> Bank transfer to {name}
      </p>
      {bank.accountNumber.trim() ? (
        <>
          <div className={qr ? "mt-4 grid gap-5 @lg:grid-cols-[190px_minmax(0,1fr)] @lg:items-center" : undefined}>
            {qr && (
              <Qr
                small
                src={qr}
                alt={`${sonali ? "Sonali e-Wallet" : name} QR code for ${bank.accountName}`}
                tone="ring-sea-teal/20"
                caption={<span className="text-sea-teal">{sonali ? "Scan with Sonali e-Wallet" : "Scan to pay"}</span>}
              />
            )}
            <div className="mt-1 divide-y divide-sea-teal/10">
              <Row k="Bank" v={bank.bank} />
              <Row k="Account name" v={bank.accountName} copy="text" />
              <Row k="Account no." v={bank.accountNumber} copy />
              <Row k="Branch" v={bank.branch} />
              <Row k="Routing no." v={bank.routing} copy />
              <Row k="SWIFT code" v={bank.swift} copy />
              <Row k="Amount" v={tk(amount)} />
              {code && <Row k="Reference" v={code} copy />}
            </div>
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-sea-body">After the transfer, type the transaction / reference number below.</p>
        </>
      ) : (
        <p className="mt-2 text-[13.5px] leading-relaxed text-sea-body">
          Message us on WhatsApp for our {name} details, then add the reference number to your order.{" "}
          <a href={waLink(whatsapp, `Hi! Please send me your ${name} details${code ? ` for order ${code}` : ""}.`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-sea-ink underline underline-offset-4">
            <WhatsAppIcon className="size-4 text-wa" /> Ask on WhatsApp
          </a>
        </p>
      )}
    </div>
  );
}
