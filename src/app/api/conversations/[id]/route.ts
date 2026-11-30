import { NextRequest, NextResponse } from "next/server";
import { deleteConversation, getConversation, getDb, listMessages, renameConversation } from "@/lib/db";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Context): Promise<Response> {
  const { id } = await ctx.params;
  const db = getDb();
  const conversation = getConversation(db, id);
  if (!conversation) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  return NextResponse.json({ conversation, messages: listMessages(db, id) });
}

export async function PATCH(req: NextRequest, ctx: Context): Promise<Response> {
  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const title = (body as { title?: unknown }).title;
  if (typeof title !== "string" || !title.trim()) {
    return NextResponse.json({ error: "Title cannot be empty." }, { status: 400 });
  }
  const db = getDb();
  if (!renameConversation(db, id, title)) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  return NextResponse.json({ conversation: getConversation(db, id) });
}

export async function DELETE(_req: NextRequest, ctx: Context): Promise<Response> {
  const { id } = await ctx.params;
  const deleted = deleteConversation(getDb(), id);
  if (!deleted) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
