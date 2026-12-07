import { NextResponse } from "next/server";
import { clientIp } from "@/lib/server/auth";
import { alertLater } from "@/lib/server/adminEvents";
import { dbEnabled } from "@/lib/server/db";
import { addMessage, checkMessage } from "@/lib/server/messages";
import { allow, tooMany } from "@/lib/server/rateLimit";
import { HOSTS } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Public: a message from the Contact us page. Saved for Website → Messages and emailed to the shop. */
export async function POST(req: Request) {
  if (!(await allow(`contact:${clientIp(req)}`, 8, 60))) return tooMany("You've sent several messages already. Please try again later, or message us on WhatsApp.");
  if (!dbEnabled()) return NextResponse.json({ error: "offline", message: "The form isn't switched on yet - please message us on WhatsApp." }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("not an object");
  } catch {
    return NextResponse.json({ error: "bad request", message: "Please refresh the page and try again." }, { status: 400 });
  }
  // the hidden trap field: a bot filled it in - say thank you and keep nothing
  if (typeof body.gr_hp === "string" && body.gr_hp.trim()) return NextResponse.json({ ok: true });
  const m = checkMessage(body);
  if ("error" in m) return NextResponse.json({ error: "invalid", message: m.error }, { status: 400 });
  try {
    await addMessage(m);
  } catch (e) {
    console.error("POST /api/site/contact failed", e);
    return NextResponse.json({ error: "unavailable", message: "Something went wrong on our side. Please try again in a minute, or message us on WhatsApp." }, { status: 503 });
  }
  alertLater(
    `New message from ${m.name}`,
    [`From: ${m.name}`, ...(m.phone ? [`Phone: ${m.phone}`] : []), ...(m.email ? [`Email: ${m.email}`] : []), "", m.message, "", `All messages: https://${HOSTS.admin}/website?tab=messages`],
    { icon: "✉️", ...(m.email ? { replyTo: m.email } : {}) },
  );
  return NextResponse.json({ ok: true });
}
