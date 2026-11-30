/** File attachments for chat: caps, validation, and the context block. */

export interface AttachmentInput {
  name: string;
  text: string;
}

/** Longest text kept from one attached file. */
export const MAX_ATTACHMENT_CHARS = 20_000;
/** Most files that can ride on one message. */
export const MAX_ATTACHMENTS = 3;
/** Total attachment text sent to the model in one message. */
export const MAX_TOTAL_ATTACHMENT_CHARS = 60_000;

/**
 * Clean an untrusted attachments value from the request body. Non-object
 * entries, missing names, and non-string text are dropped. Each text is
 * cut to MAX_ATTACHMENT_CHARS, at most MAX_ATTACHMENTS files are kept,
 * and the total is cut to MAX_TOTAL_ATTACHMENT_CHARS.
 */
export function sanitizeAttachments(input: unknown): AttachmentInput[] {
  if (!Array.isArray(input)) return [];
  const kept: AttachmentInput[] = [];
  let total = 0;
  for (const entry of input) {
    if (kept.length >= MAX_ATTACHMENTS || total >= MAX_TOTAL_ATTACHMENT_CHARS) break;
    if (!entry || typeof entry !== "object") continue;
    const { name, text } = entry as { name?: unknown; text?: unknown };
    if (typeof name !== "string" || !name.trim()) continue;
    if (typeof text !== "string" || !text) continue;
    const room = MAX_TOTAL_ATTACHMENT_CHARS - total;
    const cut = text.slice(0, Math.min(MAX_ATTACHMENT_CHARS, room));
    if (!cut) continue;
    kept.push({ name: name.trim(), text: cut });
    total += cut.length;
  }
  return kept;
}

/** The block appended to the user message sent to the model. */
export function buildAttachmentBlock(attachments: AttachmentInput[]): string {
  if (attachments.length === 0) return "";
  return attachments.map((a) => `The user attached ${a.name}:\n${a.text}`).join("\n\n");
}

/** Join the text of PDF pages in order, dropping blank pages. */
export function joinPdfPages(pages: string[]): string {
  return pages
    .map((page) => page.trim())
    .filter((page) => page.length > 0)
    .join("\n");
}

/**
 * Pull the text out of a PDF file. Uses the pdfjs-dist legacy build with
 * its worker served from Leo itself (public/pdf.worker.mjs, copied from
 * the installed package by scripts/copy-pdf-worker.mjs), so nothing is
 * fetched from a CDN at runtime. Text is cut to MAX_ATTACHMENT_CHARS.
 */
export async function extractPdfText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (typeof window !== "undefined") {
    // Browsers need a worker; Node runs it on the main thread itself.
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";
  }
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(data) });
  try {
    const doc = await loadingTask.promise;
    let text = "";
    for (let i = 1; i <= doc.numPages && text.length < MAX_ATTACHMENT_CHARS; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => ("str" in item ? item.str : "")).join(" ").trim();
      if (pageText) text = (text ? `${text}\n${pageText}` : pageText).slice(0, MAX_ATTACHMENT_CHARS);
    }
    return text;
  } finally {
    await loadingTask.destroy();
  }
}
