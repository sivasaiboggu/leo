import { NextRequest, NextResponse } from "next/server";
import { deleteMemory, getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(_req: NextRequest, ctx: Context): Promise<Response> {
  const { id } = await ctx.params;
  const deleted = deleteMemory(getDb(), id);
  if (!deleted) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
