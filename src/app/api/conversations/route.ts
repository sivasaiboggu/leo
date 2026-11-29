import { NextRequest, NextResponse } from "next/server";
import { createConversation, getDb, listConversations } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const conversations = listConversations(getDb());
  return NextResponse.json({ conversations });
}

export async function POST(req: NextRequest): Promise<Response> {
  let title = "New chat";
  try {
    const body: unknown = await req.json();
    if (body && typeof (body as { title?: unknown }).title === "string") {
      const given = ((body as { title: string }).title || "").trim();
      if (given) title = given.slice(0, 100);
    }
  } catch {
    // Empty body is fine; a default title is used.
  }
  const conversation = createConversation(getDb(), title);
  return NextResponse.json({ conversation }, { status: 201 });
}
