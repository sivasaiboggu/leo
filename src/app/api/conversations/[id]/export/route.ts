import { NextRequest, NextResponse } from "next/server";
import { buildAttachmentBlock } from "@/lib/attachments";
import { getConversation, getDb, getSetting, listMessageAttachments, listMessages } from "@/lib/db";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** Download a conversation as Markdown. */
export async function GET(_req: NextRequest, ctx: Context): Promise<Response> {
  const { id } = await ctx.params;
  const db = getDb();
  const conversation = getConversation(db, id);
  if (!conversation) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  const assistantName = getSetting(db, "assistant_name", "Leo");
  const messages = listMessages(db, id);
  const attachments = listMessageAttachments(db, id);
  const exportedOn = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const lines: string[] = [`# ${conversation.title}`, "", `Exported from Leo on ${exportedOn}.`, ""];
  for (const message of messages) {
    lines.push(message.role === "user" ? "## You" : `## ${assistantName}`);
    lines.push("");
    if (message.attachments && message.attachments.length > 0) {
      lines.push(`Attached: ${message.attachments.join(", ")}`);
      lines.push("");
    }
    lines.push(message.content, "");
    const attachedText = buildAttachmentBlock(attachments.get(message.id) ?? []);
    if (attachedText) lines.push(attachedText, "");
  }
  const markdown = lines.join("\n");
  const safeTitle = conversation.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "chat";
  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="leo-${safeTitle}.md"`,
    },
  });
}
