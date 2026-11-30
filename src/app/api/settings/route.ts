import { NextRequest, NextResponse } from "next/server";
import { getDb, getSetting, setSetting } from "@/lib/db";
import { DEFAULT_MODEL, isValidModel } from "@/lib/models";
import { isValidTone, resolveTone } from "@/lib/prompt";

export const dynamic = "force-dynamic";

function currentSettings(db: ReturnType<typeof getDb>) {
  const model = getSetting(db, "model", DEFAULT_MODEL);
  return {
    assistantName: getSetting(db, "assistant_name", "Leo"),
    tone: resolveTone(getSetting(db, "tone", "warm")),
    model: isValidModel(model) ? model : DEFAULT_MODEL,
  };
}

export async function GET(): Promise<Response> {
  return NextResponse.json({ settings: currentSettings(getDb()) });
}

export async function PUT(req: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Settings must be a JSON object." }, { status: 400 });
  }
  const input = body as { assistantName?: unknown; tone?: unknown; model?: unknown };
  const changes: [string, string][] = [];

  if (input.assistantName !== undefined) {
    if (typeof input.assistantName !== "string" || !input.assistantName.trim()) {
      return NextResponse.json({ error: "Assistant name cannot be empty." }, { status: 400 });
    }
    if (input.assistantName.trim().length > 40) {
      return NextResponse.json({ error: "Keep the name under 40 characters." }, { status: 400 });
    }
    changes.push(["assistant_name", input.assistantName.trim()]);
  }

  if (input.tone !== undefined) {
    if (!isValidTone(input.tone)) {
      return NextResponse.json({ error: "Tone must be warm, balanced, or concise." }, { status: 400 });
    }
    changes.push(["tone", input.tone]);
  }

  if (input.model !== undefined) {
    if (!isValidModel(input.model)) {
      return NextResponse.json({ error: "Model must be openai/gpt-oss-20b or openai/gpt-oss-120b." }, { status: 400 });
    }
    changes.push(["model", input.model]);
  }

  const db = getDb();
  db.exec("BEGIN");
  try {
    for (const [key, value] of changes) setSetting(db, key, value);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return NextResponse.json({ settings: currentSettings(db) });
}
