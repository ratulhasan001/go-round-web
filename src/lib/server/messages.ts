import { db, ensureSchema } from "./db";

/**
 * Messages sent from the store's Contact us form (gr_messages). The admin reads them on Website → Messages and gets
 * each new one by email (the alert address, with Reply going to the customer).
 */
export interface ContactMessage {
  id: string;
  at: string; // ISO time
  name: string;
  phone: string;
  email: string;
  message: string;
  read: boolean;
}

/** What a customer typed, checked: a reason to refuse it, or the cleaned-up message. */
export function checkMessage(body: Record<string, unknown>): { error: string } | Omit<ContactMessage, "id" | "at" | "read"> {
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
  const name = str(body.name, 80);
  const phone = str(body.phone, 30);
  const email = str(body.email, 120).toLowerCase();
  const message = typeof body.message === "string" ? body.message.replace(/\r\n/g, "\n").trim().slice(0, 3000) : "";
  if (name.length < 2) return { error: "Please write your name." };
  if (!phone && !email) return { error: "Please give a phone number or an email address, so we can reply." };
  if (phone && !/^\+?[\d\s-]{7,20}$/.test(phone)) return { error: "Please check the phone number." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please check the email address." };
  if (message.length < 5) return { error: "Please write your message." };
  return { name, phone, email, message };
}

export async function addMessage(m: Omit<ContactMessage, "id" | "at" | "read">) {
  await ensureSchema();
  await db()`insert into gr_messages (name, phone, email, message) values (${m.name}, ${m.phone}, ${m.email}, ${m.message})`;
  await db()`delete from gr_messages where at < now() - interval '2 years'`;
}

export async function listMessages(limit = 200): Promise<ContactMessage[]> {
  await ensureSchema();
  const rows = await db()<{ id: string; at: Date; name: string; phone: string; email: string; message: string; read: boolean }[]>`
    select id, at, name, phone, email, message, read from gr_messages order by at desc limit ${limit}`;
  return rows.map((r) => ({ ...r, id: String(r.id), at: new Date(r.at).toISOString() }));
}

export async function markMessage(id: string, read: boolean) {
  await ensureSchema();
  await db()`update gr_messages set read = ${read} where id = ${id}`;
}

export async function deleteMessage(id: string) {
  await ensureSchema();
  await db()`delete from gr_messages where id = ${id}`;
}
