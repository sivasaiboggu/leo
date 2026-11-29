import { NextRequest, NextResponse } from "next/server";
import { getDb, getSetting, setSetting } from "@/lib/db";
import type { Tone } from "@/lib/types";

export const dynamic = "force-dynamic";

const TONES: Tone[] = ["warm", "balanced", "concise"];

export async function GET(): Promise<Response> {
  const db = getDb();
  return NextResponse.json({
    settings: {
      assistantName: getSetting(db, "assistant_name", "Leo"),
      tone: getSetting(db, "tone", "warm"),
    },
  });
}

export async function PUT(req: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const input = body as { assistantName?: unknown; tone?: unknown };
  const db = getDb();

  if (input.assistantName !== undefined) {
    if (typeof input.assistantName !== "string" || !input.assistantName.trim()) {
      return NextResponse.json({ error: "Assistant name cannot be empty." }, { status: 400 });
    }
    if (input.assistantName.trim().length > 40) {
      return NextResponse.json({ error: "Keep the name under 40 characters." }, { status: 400 });
    }
    setSetting(db, "assistant_name", input.assistantName.trim());
  }

  if (input.tone !== undefined) {
    if (typeof input.tone !== "string" || !TONES.includes(input.tone as Tone)) {
      return NextResponse.json({ error: "Tone must be warm, balanced, or concise." }, { status: 400 });
    }
    setSetting(db, "tone", input.tone);
  }

  return NextResponse.json({
    settings: {
      assistantName: getSetting(db, "assistant_name", "Leo"),
      tone: getSetting(db, "tone", "warm"),
    },
  });
}
