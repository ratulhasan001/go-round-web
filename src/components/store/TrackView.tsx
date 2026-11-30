"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Check, Download, FileText, Hourglass, Loader2, PartyPopper, Search, Truck } from "lucide-react";
import { ORDER_HINT, ORDER_LABEL, PAY_LABEL, PROGRESS_LABEL, PROGRESS_STEPS, progressAt, progressIndex, cleanCode, fmtWhen, payChargeLabel, payState, repriceOrder, tk, waLink } from "@/lib/site";
import { isWallet } from "@/lib/types";
import type { OrderView } from "@/lib/server/orders";
import { recentOrders, useShop } from "./StoreContext";
import { PayMethodPicker, PaymentInfo } from "./PaymentInfo";
import { ProductImage } from "./ProductImage";
import { WhatsAppIcon } from "./Icons";
import { Panel, SeaField, SeaInput, btn, cx } from "./ui";
import { useClientValue } from "@/components/ui";
import { type BrowserKind, browserKind, inChrome } from "@/lib/inAppBrowser";
import { couponLabel } from "@/lib/couponRules";

/** Order status for guests: type the mobile number the order was placed with to see its orders, open one, get the receipt. */
export function TrackView() {
  const params = useSearchParams();
  const { shop, online } = useShop();
  const [phone, setPhone] = useState(() => (params.get("phone") ?? "").replace(/\D/g, ""));
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "missing" | "short" | "error">("idle");
  const placed = params.get("placed") === "1";
  const wanted = cleanCode(params.get("code") ?? ""); // links in WhatsApp updates name the order
  const linkPhone = (params.get("phone") ?? "").replace(/\D/g, ""); // ...and the customer's number, so it opens straight away

  const show = useCallback(
    (list: OrderView[], pick?: string) => {
      setOrders(list);
      // straight to the order when there is only one, or when the link named it
      const hit = list.find((o) => o.code === (pick ?? wanted)) ?? (list.length === 1 ? list[0] : undefined);
      setOpenId(hit?.id ?? null);
      setState("idle");
    },
    [wanted],
  );

  const look = useCallback(
    async (body: { phone: string } | { code: string; phone: string }) => {
      setState("busy");
      try {
        const res = await fetch("/api/site/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const b = await res.json().catch(() => ({}));
        if (res.ok && (b.orders || b.order)) show(b.orders ?? [b.order]);
        else setState(res.status === 404 ? "missing" : "error");
      } catch {
        setState("error");
      }
    },
    [show],
  );

  // an order placed on this browser, or opened from a WhatsApp link with its code and number, fills itself in
  useEffect(() => {
    if (!wanted) return;
    const phone = linkPhone.length >= 10 ? linkPhone : recentOrders().find((o) => o.code === wanted)?.phone;
    if (phone) void look({ code: wanted, phone }); // eslint-disable-line react-hooks/set-state-in-effect -- one-time lookup for the order the link names
  }, [wanted, linkPhone, look]);

  const open = orders?.find((o) => o.id === openId);
  if (open)
    return (
      <OrderCard
        order={open}
        placed={placed && open.code === wanted}
        onChange={(o) => setOrders((list) => (list ?? []).map((x) => (x.id === o.id ? o : x)))}
        phone={open.customer.phone}
        onBack={() => {
          setOpenId(null);
          if ((orders?.length ?? 0) <= 1) setOrders(null);
        }}
        backLabel={(orders?.length ?? 0) > 1 ? "All orders on this number" : "Check another number"}
      />
    );

  if (orders?.length)
    return (
      <Panel className="mx-auto max-w-2xl">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="store-eyebrow">Your orders</p>
            <p className="mt-2 font-serif text-[26px] leading-tight">
              {orders.length} order{orders.length === 1 ? "" : "s"} on <span className="font-sans text-[0.85em] font-extrabold tabular-nums tracking-normal">{orders[0]!.customer.phone}</span>
            </p>
          </div>
          <button onClick={() => setOrders(null)} className="text-[13.5px] font-bold text-sea-teal hover:underline">
            Use another number
          </button>
        </div>
        <ul className="mt-5 grid gap-2.5">
          {orders.map((o) => (
            <li key={o.id}>
              <button
                onClick={() => setOpenId(o.id)}
                className="flex w-full items-center gap-3 rounded-2xl border border-sea-line bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-sea-ink/30 hover:shadow-[0_14px_30px_-24px_rgba(17,58,45,0.6)]"
              >
                <span className="size-14 shrink-0 overflow-hidden rounded-xl ring-1 ring-sea-line">
                  <ProductImage src={o.items[0]?.image} name={o.items[0]?.name ?? o.code} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 text-[14.5px] font-extrabold">
                    {o.code}
                    <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide", o.status === "cancelled" ? "bg-red-50 text-red-700" : o.status === "placed" ? "bg-amber-50 text-amber-700" : "bg-sea-teal-soft text-sea-teal")}>
                      {o.status === "placed" ? PAY_LABEL[payState(o)] : ORDER_LABEL[o.status]}
                    </span>
                  </span>
                  <span className="block truncate text-[13px] text-sea-muted">
                    {fmtWhen(o.createdAt)} · {o.items.reduce((n, i) => n + i.qty, 0)} item{o.items.reduce((n, i) => n + i.qty, 0) === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="text-[15px] font-extrabold tabular-nums">{tk(o.total)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.replace(/\D/g, "").length < 10) return setState("short");
    void look({ phone });
  };

  return (
    <Panel className="mx-auto max-w-lg">
      <form onSubmit={submit} className="grid gap-4">
        <SeaField label="Mobile number" hint="the one you ordered with" htmlFor="t-phone">
          <SeaInput
            id="t-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (state !== "busy") setState("idle");
            }}
            placeholder="01XXXXXXXXX"
            className="text-center text-[19px] font-bold tracking-[0.06em]"
            required
            autoFocus
          />
        </SeaField>
        {state === "short" && <p className="text-[13.5px] font-semibold text-red-600">Please type the full mobile number, e.g. 01712345678.</p>}
        {state === "missing" && <p className="text-[13.5px] font-semibold text-red-600">We couldn&apos;t find any orders on that number. Please check it, or try the other number you may have used.</p>}
        {state === "error" && <p className="text-[13.5px] font-semibold text-red-600">Something went wrong. Please try again.</p>}
        {!online && <p className="text-[13.5px] font-semibold text-sea-muted">Order status isn&apos;t available yet - please ask us on WhatsApp.</p>}
        <button type="submit" disabled={state === "busy" || !online} className={btn("primary", "lg", "w-full")}>
          {state === "busy" ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />} Check order status
        </button>
        <p className="text-center text-[13px] text-sea-muted">
          Can&apos;t find it?{" "}
          <a href={waLink(shop.site.whatsapp, "Hi! I'd like to check my order status.")} target="_blank" rel="noopener noreferrer" className="font-bold text-sea-teal hover:underline">
            Ask us on WhatsApp
          </a>
        </p>
      </form>
    </Panel>
  );
}

export function OrderCard({
  order, placed, onChange, phone, onBack, backLabel = "Check another order",
}: {
  order: OrderView;
  placed?: boolean;
  onChange?: (o: OrderView) => void;
  phone?: string;
  onBack?: () => void;
  backLabel?: string;
}) {
  const { shop } = useShop();
  const stepIdx = progressIndex(order);
  const cancelled = order.status === "cancelled";
  const pay = payState(order);
  const waiting = !cancelled && pay === "submitted";

  // while the shop is checking the payment, look for the approval every 30 seconds
  useEffect(() => {
    if (!onChange || !phone || cancelled || pay === "verified") return;
    const id = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const res = await fetch("/api/site/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: order.code, phone }) }).catch(() => null);
      const b = res?.ok ? await res.json().catch(() => null) : null;
      if (b?.order && b.order.updatedAt !== order.updatedAt) onChange(b.order);
    }, 30_000);
    return () => clearInterval(id);
  }, [onChange, phone, cancelled, pay, order.code, order.updatedAt]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
        {placed && (
          <div className="sea-sheet-in flex items-start gap-4 rounded-[28px] bg-sea-ink p-6 text-sea-cream">
            <PartyPopper className="mt-1 size-7 shrink-0 text-sea-sprout" />
            <div>
              <p className="font-serif text-[26px] leading-tight">Thank you, {order.customer.name.split(" ")[0]}!</p>
              <p className="mt-1 text-[14.5px] text-sea-cream/80">
                Your order <b className="text-white">{order.code}</b> is in. We&apos;ll check your payment and approve it - your receipt will then be ready right here. Check back any time on Order status with your mobile number.
              </p>
            </div>
          </div>
        )}

        <Panel>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="store-eyebrow">Order {order.code}</p>
              <p className="mt-2 font-serif text-[30px] font-bold uppercase leading-tight tracking-wide">{cancelled ? <em className="text-red-700">Cancelled</em> : PROGRESS_LABEL[PROGRESS_STEPS[stepIdx] ?? order.status]}</p>
              <p className="mt-1 text-[14px] text-sea-body">
                {order.status === "placed" ? (pay === "submitted" ? "Your payment is waiting for our approval." : pay === "rejected" ? "We couldn't find your payment yet." : "Waiting for your payment.") : ORDER_HINT[order.status]}
              </p>
            </div>
            <p className="text-[12.5px] font-semibold text-sea-muted">Placed {fmtWhen(order.createdAt)}</p>
          </div>

          {!cancelled && (
            <ol className="mt-7 grid grid-cols-3 gap-x-1 gap-y-4 sm:grid-cols-6">
              {PROGRESS_STEPS.map((s, i) => {
                const done = i <= stepIdx;
                const t = progressAt(order, s);
                return (
                  <li key={s} className="flex flex-col">
                    <span className={cx("h-1.5 rounded-full transition-colors duration-700", done ? "bg-sea-leaf" : "bg-sea-line")} />
                    <span className={cx("mt-2.5 flex items-start gap-1 text-[11.5px] font-extrabold uppercase leading-tight tracking-wide sm:text-[13px]", done ? "text-sea-ink" : "text-sea-muted")}>
                      {done && <Check className="mt-px size-3.5 shrink-0 text-sea-leaf" strokeWidth={3} />}
                      {PROGRESS_LABEL[s]}
                    </span>
                    {t && done && <span className="text-[11px] text-sea-muted">{new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" })}</span>}
                  </li>
                );
              })}
            </ol>
          )}
          {order.tracking && (
            <p className="mt-6 flex items-start gap-2.5 rounded-2xl bg-sea-teal-soft px-4 py-3 text-[14px] text-sea-ink">
              <Truck className="mt-0.5 size-[18px] shrink-0 text-sea-teal" />
              <span className="min-w-0 whitespace-pre-line [overflow-wrap:anywhere]">
                {order.tracking.split(/(https?:\/\/\S+)/).map((part, i) =>
                  /^https?:\/\//.test(part) ? (
                    <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="font-bold text-sea-teal underline underline-offset-2">
                      {part}
                    </a>
                  ) : (
                    part
                  ),
                )}
              </span>
            </p>
          )}
        </Panel>

        {waiting && (
          <div className="flex items-start gap-4 rounded-[28px] border border-amber-200 bg-amber-50 p-5 sm:p-6">
            <Hourglass className="mt-0.5 size-7 shrink-0 animate-[spin_3s_ease-in-out_infinite] text-amber-600" />
            <div>
              <p className="font-serif text-[22px] leading-tight text-sea-ink">Waiting for approval</p>
              <p className="mt-1 text-[14px] leading-relaxed text-sea-body">
                We&apos;re checking your {tk(order.total)} {order.payment.method} payment
                {order.payment.trxId && (
                  <>
                    {" "}
                    (TrxID <b>{order.payment.trxId}</b>)
                  </>
                )}{" "}
                by hand. Once it&apos;s approved, your receipt appears on this page - no need to refresh.
              </p>
            </div>
          </div>
        )}

        {!cancelled && pay === "verified" && <ReceiptBlock order={order} phone={phone} />}

        {!cancelled && pay !== "verified" && <PaymentBlock key={`${pay}-${order.payment.submittedAt ?? 0}`} order={order} phone={phone} onChange={onChange} />}

        <Panel>
          <h2 className="font-serif text-[22px]">Items</h2>
          <ul className="mt-4 grid gap-3">
            {order.items.map((i) => (
              <li key={`${i.productId}~${i.variantId ?? ""}`} className="flex items-center gap-3">
                <span className="size-14 shrink-0 overflow-hidden rounded-xl ring-1 ring-sea-line">
                  <ProductImage src={i.image} name={i.name} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[14.5px] font-bold">{i.name}</span>
                  <span className="text-[13px] text-sea-muted">
                    {i.qty} × {tk(i.price)}
                  </span>
                </span>
                <span className="text-[14.5px] font-extrabold tabular-nums">{tk(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid gap-1.5 border-t border-sea-line pt-4 text-[14px]">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="font-bold tabular-nums">{tk(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Delivery · {order.zone}</dt>
              <dd className="font-bold tabular-nums">{order.deliveryQuote ? "By location - we'll message you" : order.delivery ? tk(order.delivery) : "Free"}</dd>
            </div>
            {order.coupon && (
              <div className="flex justify-between gap-3 text-sea-leaf">
                <dt>
                  Coupon {order.coupon.code} · {couponLabel(order.coupon)}
                </dt>
                <dd className="shrink-0 font-bold tabular-nums">{order.coupon.amount > 0 ? `− ${tk(order.coupon.amount)}` : "Applied"}</dd>
              </div>
            )}
            {!!order.payCharge && (
              <div className="flex justify-between">
                <dt>{payChargeLabel(order.payment.method)}</dt>
                <dd className="font-bold tabular-nums">{tk(order.payCharge)}</dd>
              </div>
            )}
            <div className="mt-1 flex justify-between text-[17px]">
              <dt className="font-extrabold">Total</dt>
              <dd className="font-extrabold tabular-nums">{tk(order.total)}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      <aside className="grid content-start gap-4 lg:sticky lg:top-24">
        <Panel>
          <h2 className="store-eyebrow">Delivering to</h2>
          <p className="mt-3 text-[15px] font-bold">{order.customer.name}</p>
          <p className="text-[14px] text-sea-body">{order.customer.phone}</p>
          <p className="mt-1 whitespace-pre-line text-[14px] text-sea-body">{order.customer.address}</p>
        </Panel>
        <a href={waLink(shop.site.whatsapp, `Hi! I have a question about my order ${order.code}.`)} target="_blank" rel="noopener noreferrer" className={btn("outline", "lg", "w-full")}>
          <WhatsAppIcon className="size-5 text-wa" /> Questions? WhatsApp us
        </a>
        {onBack && (
          <button onClick={onBack} className="text-[13.5px] font-bold text-sea-muted hover:text-sea-ink">
            {backLabel}
          </button>
        )}
      </aside>
    </div>
  );
}

function PaymentBlock({ order, phone, onChange }: { order: OrderView; phone?: string; onChange?: (o: OrderView) => void }) {
  const { shop } = useShop();
  const pay = payState(order);
  const [editing, setEditing] = useState(pay === "awaiting" || pay === "rejected");
  const [method, setMethod] = useState(order.payment.method);
  const [trxId, setTrxId] = useState(order.payment.trxId ?? "");
  const [sender, setSender] = useState(order.payment.sender ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/site/pay", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: order.code, phone: phone || order.customer.phone, method, trxId, sender }),
    }).catch(() => null);
    const b = await res?.json().catch(() => ({}));
    setBusy(false);
    if (res?.ok && b.order) {
      onChange?.(b.order);
      setEditing(false);
    } else setErr(b?.fields?.trxId ?? b?.message ?? "Couldn't save. Please try again.");
  };

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-[22px]">Payment</h2>
        <span
          className={cx(
            "rounded-full px-3 py-1 text-[12.5px] font-extrabold",
            pay === "verified" ? "bg-sea-sprout/25 text-sea-moss" : pay === "submitted" ? "bg-sea-teal-soft text-sea-teal" : pay === "rejected" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800",
          )}
        >
          {PAY_LABEL[pay]}
        </span>
      </div>
      {pay === "verified" ? (
        <p className="mt-3 text-[14.5px] text-sea-body">
          We received {tk(order.total)} by {order.payment.method}. Thank you!
        </p>
      ) : editing && onChange ? (
        <form onSubmit={save} className="mt-4 grid gap-4">
          {pay === "rejected" && (
            <p className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-[13.5px] font-semibold text-red-700">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              We couldn&apos;t find a payment with transaction ID {order.payment.trxId}. Please check the number in your {isWallet(order.payment.method) ? `${order.payment.method} message` : "bank app"} and send it again.
            </p>
          )}
          <PayMethodPicker site={shop.site} value={method} onChange={setMethod} name="pay-method" />
          <PaymentInfo shop={shop} method={method} amount={repriceOrder(order, method).total} code={order.code} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SeaField label={isWallet(method) ? "Transaction ID (TrxID)" : "Transaction / reference no."} error={err} htmlFor="p-trx">
              <SeaInput id="p-trx" value={trxId} onChange={(e) => setTrxId(e.target.value.toUpperCase())} autoCapitalize="characters" required invalid={!!err} />
            </SeaField>
            <SeaField label="Paid from" hint="optional" htmlFor="p-sender">
              <SeaInput id="p-sender" value={sender} onChange={(e) => setSender(e.target.value)} placeholder={isWallet(method) ? `Your ${method} number` : "Account name"} />
            </SeaField>
          </div>
          <button type="submit" disabled={busy || !trxId.trim()} className={btn("teal", "lg", "w-full sm:w-auto sm:justify-self-start")}>
            {busy && <Loader2 className="size-4 animate-spin" />} I&apos;ve paid - send details
          </button>
        </form>
      ) : (
        <div className="mt-3 text-[14.5px] text-sea-body">
          <p>
            {order.payment.method}
            {order.payment.trxId && (
              <>
                {" "}
                · TrxID <b className="text-sea-ink">{order.payment.trxId}</b>
              </>
            )}
            {order.payment.submittedAt && <span className="text-sea-muted"> · sent {fmtWhen(order.payment.submittedAt)}</span>}
          </p>
          <p className="mt-1 text-[13.5px] text-sea-muted">We&apos;ll approve your order as soon as we see the payment.</p>
          {onChange && (
            <button onClick={() => setEditing(true)} className="mt-3 text-[13.5px] font-bold text-sea-teal hover:underline">
              Change payment details
            </button>
          )}
        </div>
      )}
    </Panel>
  );
}

/**
 * The receipt the shop made when it approved the payment, as the same A4 PDF the shop prints. The server builds the PDF
 * and the button is a plain link to it, so every phone browser can save it (building it in the browser failed on Opera,
 * Opera Mini and in-app browsers).
 */
function ReceiptBlock({ order, phone }: { order: OrderView; phone?: string }) {
  const [link, setLink] = useState<{ url: string } | "loading" | "missing" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const who = phone || order.customer.phone;
  const ready = !!order.invoiceNumber;
  useEffect(() => {
    if (!ready) return;
    let live = true;
    fetch("/api/site/receipt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: order.code, phone: who }) })
      .then(async (res) => {
        if (res.status === 409) return "missing" as const;
        const b = (await res.json().catch(() => null)) as { url?: unknown } | null;
        return res.ok && typeof b?.url === "string" ? { url: b.url } : ("error" as const);
      })
      .catch(() => "error" as const)
      .then((next) => {
        if (live) setLink(next);
      });
    return () => {
      live = false;
    };
  }, [ready, order.code, order.invoiceNumber, who, attempt]);
  const retry = () => {
    setLink("loading");
    setAttempt((n) => n + 1);
  };
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[28px] border border-sea-sprout/50 bg-[#eef5e6] p-5 sm:p-6">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sea-ink text-sea-sprout">
        <FileText className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-serif text-[22px] leading-tight">Payment approved</p>
        <p className="mt-0.5 text-[14px] text-sea-body">
          {link === "missing" || !ready ? "Your receipt is being prepared - it will be here shortly." : `Your receipt ${order.invoiceNumber} is ready.`}
          {link === "error" && <span className="block font-semibold text-red-600">Couldn&apos;t get your receipt. Please try again.</span>}
        </p>
      </div>
      {ready &&
        link !== "missing" &&
        (typeof link === "object" ? (
          <ReceiptLink url={link.url} />
        ) : link === "error" ? (
          <button onClick={retry} className={btn("primary", "lg", "w-full sm:w-auto")}>
            <Download className="size-4" /> Try again
          </button>
        ) : (
          <button disabled className={btn("primary", "lg", "w-full sm:w-auto")}>
            <Loader2 className="size-4 animate-spin" /> Download receipt
          </button>
        ))}
    </div>
  );
}

/**
 * The receipt's download button. The browsers inside Messenger, Facebook or Instagram can't save files, so there the
 * button opens the download in Chrome (Android) or shows the receipt to save from the share button (iPhone).
 */
function ReceiptLink({ url }: { url: string }) {
  const kind = useClientValue(() => browserKind(navigator.userAgent), "normal" as BrowserKind);
  const full = useClientValue(() => new URL(url, window.location.origin).href, url);
  const cls = btn("primary", "lg", "w-full sm:w-auto");
  if (kind === "normal")
    return (
      <a href={url} className={cls}>
        <Download className="size-4" /> Download receipt
      </a>
    );
  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:max-w-[260px]">
      {kind === "android-in-app" ? (
        <a href={inChrome(full)} className={cls}>
          <Download className="size-4" /> Download in Chrome
        </a>
      ) : (
        <a href={`${url}&inline=1`} className={cls}>
          <FileText className="size-4" /> Open receipt
        </a>
      )}
      <p className="text-[12.5px] leading-snug text-sea-muted">
        {kind === "android-in-app" ? (
          <>
            This app&apos;s browser can&apos;t save files, so the receipt downloads in Chrome. If nothing happens, tap{" "}
            <b className="text-sea-ink">⋮ → Open in browser</b>, or{" "}
            <a href={url} className="font-bold text-sea-teal underline underline-offset-2">
              try here
            </a>
            .
          </>
        ) : (
          <>
            The receipt opens on screen - tap the <b className="text-sea-ink">share button</b> to save it to Files or send it.
          </>
        )}
      </p>
    </div>
  );
}
