import { NextResponse } from "next/server";
import { adminAuthed } from "@/lib/server/auth";
import { dbEnabled } from "@/lib/server/db";
import { deleteMessage, listMessages, markMessage } from "@/lib/server/messages";

export const dynamic = "force-dynamic";
const headers = { "cache-control": "no-store" };
const unauthorized = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });
const idOf = (v: unknown) => (typeof v === "string" && /^\d{1,18}$/.test(v) ? v : null);

/** Admin: messages from the store's Contact us form, newest first (Website → Messages). */
export async function GET() {
  if (!(await adminAuthed())) return unauthorized();
  if (!dbEnabled()) return NextResponse.json({ db: false, messages: [] }, { headers });
  try {
    return NextResponse.json({ db: true, messages: await listMessages() }, { headers });
  } catch (e) {
    console.error("GET /api/messages failed", e);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  }
}

/** Admin: marks a message read or unread ({ id, read }). */
export async function PATCH(req: Request) {
  if (!(await adminAuthed())) return unauthorized();
  const b = (await req.json().catch(() => null)) as { id?: unknown; read?: unknown } | null;
  const id = idOf(b?.id);
  if (!id || typeof b?.read !== "boolean") return NextResponse.json({ error: "bad request" }, { status: 400 });
  await markMessage(id, b.read);
  return NextResponse.json({ ok: true });
}

/** Admin: deletes a message (?id=). */
export async function DELETE(req: Request) {
  if (!(await adminAuthed())) return unauthorized();
  const id = idOf(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await deleteMessage(id);
  return NextResponse.json({ ok: true });
}
