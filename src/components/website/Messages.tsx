"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, MailOpen, MessageCircle, Phone, RefreshCw, Trash2 } from "lucide-react";
import type { ContactMessage } from "@/lib/server/messages";
import { waLink } from "@/lib/site";
import { Button, Card, SectionTitle, cx } from "@/components/ui";

type Data = { db: boolean; messages: ContactMessage[] };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Website → Messages: what customers sent from the Contact us page, newest first. Opening one marks it read. */
export function MessagesPanel({ cloud }: { cloud: boolean }) {
  const [data, setData] = useState<Data | null | "error">(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/messages", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setData((await res.json()) as Data);
    } catch {
      setData((d) => (d && d !== "error" ? d : "error"));
    }
    setBusy(false);
  }, []);
  useEffect(() => {
    if (!cloud) return;
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [cloud, load]);

  const patch = (id: string, read: boolean) => {
    setData((d) => (d && d !== "error" ? { ...d, messages: d.messages.map((m) => (m.id === id ? { ...m, read } : m)) } : d));
    void fetch("/api/messages", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, read }) });
  };
  const remove = (id: string) => {
    setConfirm("");
    setData((d) => (d && d !== "error" ? { ...d, messages: d.messages.filter((m) => m.id !== id) } : d));
    void fetch(`/api/messages?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  };

  const list = data && data !== "error" ? data.messages : [];
  const unread = list.filter((m) => !m.read).length;

  return (
    <Card className="p-5 sm:p-6">
      <SectionTitle
        icon={<Mail className="size-4" />}
        title={`Messages${unread ? ` · ${unread} new` : ""}`}
        hint="Sent from the Contact us page. Each one is also emailed to you - reply to that email to answer by email."
        action={
          <Button size="sm" variant="ghost" onClick={() => void load()} disabled={busy || !cloud}>
            <RefreshCw className={cx("size-4", busy && "animate-spin")} /> Refresh
          </Button>
        }
      />
      {!cloud ? (
        <p className="text-[14px] text-muted">Messages are kept online - they show here when the app is connected to the cloud.</p>
      ) : data === null ? (
        <p className="text-[14px] text-muted">Loading…</p>
      ) : data === "error" ? (
        <p className="text-[14px] text-red-600">Couldn&apos;t load the messages. Check the connection and press Refresh.</p>
      ) : !list.length ? (
        <p className="text-[14px] text-muted">No messages yet.</p>
      ) : (
        <ul className="grid gap-3">
          {list.map((m) => (
            <li key={m.id} className={cx("rounded-2xl border p-4", m.read ? "border-line bg-white" : "border-lime/60 bg-lime/10")}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-[15px] font-extrabold">
                  {!m.read && <span className="mr-2 inline-block size-2 rounded-full bg-deep align-middle" aria-label="New" />}
                  {m.name}
                </p>
                <p className="text-[12.5px] text-muted">{when(m.at)}</p>
              </div>
              <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed">{m.message}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {m.phone && (
                  <>
                    <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-[13px] font-bold hover:bg-canvas">
                      <Phone className="size-4" /> {m.phone}
                    </a>
                    <a href={waLink(m.phone, `Hi ${m.name}! `)} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-[13px] font-bold hover:bg-canvas">
                      <MessageCircle className="size-4" /> WhatsApp
                    </a>
                  </>
                )}
                {m.email && (
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent("Your message to Go Round")}`} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-[13px] font-bold hover:bg-canvas">
                    <Mail className="size-4" /> {m.email}
                  </a>
                )}
                <span className="flex-1" />
                <Button size="sm" variant="ghost" onClick={() => patch(m.id, !m.read)}>
                  {m.read ? <Mail className="size-4" /> : <MailOpen className="size-4" />} {m.read ? "Mark unread" : "Mark read"}
                </Button>
                {confirm === m.id ? (
                  <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(m.id)}>
                    <Trash2 className="size-4" /> Delete for good?
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setConfirm(m.id)} aria-label="Delete message">
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
