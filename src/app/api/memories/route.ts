import { NextRequest, NextResponse } from "next/server";
import { addMemory, getDb, listMemories } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  return NextResponse.json({ memories: listMemories(getDb()) });
}

export async function POST(req: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const fact = typeof (body as { fact?: unknown }).fact === "string" ? (body as { fact: string }).fact : "";
  if (!fact.trim()) {
    return NextResponse.json({ error: "Write the fact first." }, { status: 400 });
  }
  if (fact.trim().length > 500) {
    return NextResponse.json({ error: "Keep each fact under 500 characters." }, { status: 400 });
  }
  const memory = addMemory(getDb(), fact);
  if (!memory) {
    return NextResponse.json({ error: "That fact is already saved." }, { status: 409 });
  }
  return NextResponse.json({ memory }, { status: 201 });
}
