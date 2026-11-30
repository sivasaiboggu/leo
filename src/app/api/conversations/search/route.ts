import { NextRequest, NextResponse } from "next/server";
import { getDb, searchConversations } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Search conversation titles and message text. GET ?q=... */
export async function GET(req: NextRequest): Promise<Response> {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (!q.trim()) return NextResponse.json({ results: [] });
  return NextResponse.json({ results: searchConversations(getDb(), q) });
}
