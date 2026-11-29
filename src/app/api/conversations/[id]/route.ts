import { NextRequest, NextResponse } from "next/server";
import { deleteConversation, getConversation, getDb, listMessages } from "@/lib/db";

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

export async function DELETE(_req: NextRequest, ctx: Context): Promise<Response> {
  const { id } = await ctx.params;
  const deleted = deleteConversation(getDb(), id);
  if (!deleted) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
