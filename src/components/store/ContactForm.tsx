"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Panel, SeaField, SeaInput, SeaTextarea, btn } from "./ui";

const EMPTY = { name: "", phone: "", email: "", message: "", gr_hp: "" };

/** Contact us: a message to the shop - saved for the admin (Website → Messages) and emailed to the shop. */
export function ContactForm() {
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!f.phone.trim() && !f.email.trim()) return setError("Please give a phone number or an email address, so we can reply.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/site/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
      const b = await res.json().catch(() => ({}));
      if (res.ok && b.ok) {
        setSent(true);
        setF(EMPTY);
      } else setError(b.message ?? `Something went wrong (error ${res.status}). Please try again.`);
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <Panel id="message" className="mt-4">
      <h2 className="font-serif text-[26px] sm:text-[30px]">
        Send us a <em className="text-sea-teal">message</em>
      </h2>
      <p className="mt-1 text-[14.5px] text-sea-body">We usually reply within a day, by phone, WhatsApp or email.</p>
      {sent ? (
        <div className="mt-5 flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-sea-line" role="status">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-sea-teal" />
          <div>
            <p className="font-bold">Thank you! Your message has reached us.</p>
            <button type="button" onClick={() => setSent(false)} className="mt-1 text-[13.5px] font-bold text-sea-teal hover:underline">
              Send another message
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="relative mt-5 grid gap-4 sm:grid-cols-2" noValidate>
          <SeaField label="Your name" htmlFor="c-name" className="sm:col-span-2">
            <SeaInput id="c-name" value={f.name} onChange={set("name")} autoComplete="name" required maxLength={80} />
          </SeaField>
          <SeaField label="Phone number" hint="Phone or email" htmlFor="c-phone">
            <SeaInput id="c-phone" type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="01XXXXXXXXX" maxLength={30} />
          </SeaField>
          <SeaField label="Email" hint="optional" htmlFor="c-email">
            <SeaInput id="c-email" type="email" value={f.email} onChange={set("email")} autoComplete="email" maxLength={120} />
          </SeaField>
          <SeaField label="Message" htmlFor="c-message" className="sm:col-span-2">
            <SeaTextarea id="c-message" value={f.message} onChange={set("message")} rows={5} required maxLength={3000} placeholder="Your question about plants, an order or your tank" />
          </SeaField>
          {/* trap for bots: hidden from people */}
          <input name="gr_hp" value={f.gr_hp} onChange={set("gr_hp")} tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" className="absolute -left-[9999px] size-px opacity-0" aria-hidden />
          {error && (
            <p className="text-[13.5px] font-semibold text-red-600 sm:col-span-2" role="alert">
              {error}
            </p>
          )}
          <div className="sm:col-span-2">
            <button type="submit" disabled={busy} className={btn("primary", "lg", "w-full sm:w-auto")}>
              {busy ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />} Send message
            </button>
          </div>
        </form>
      )}
    </Panel>
  );
}
