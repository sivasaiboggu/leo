import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAttachmentBlock,
  extractPdfText,
  joinPdfPages,
  MAX_ATTACHMENT_CHARS,
  MAX_ATTACHMENTS,
  MAX_TOTAL_ATTACHMENT_CHARS,
  sanitizeAttachments,
} from "../src/lib/attachments.ts";

test("sanitizeAttachments drops bad entries and caps text, count, and total", () => {
  assert.deepEqual(sanitizeAttachments(undefined), []);
  assert.deepEqual(sanitizeAttachments("nope"), []);
  assert.deepEqual(
    sanitizeAttachments([
      { name: "a.txt", text: "hello" },
      { name: "", text: "no name" },
      { name: "b.txt", text: 42 },
      null,
      "junk",
      { name: "c.txt", text: "world" },
    ]),
    [
      { name: "a.txt", text: "hello" },
      { name: "c.txt", text: "world" },
    ],
  );
  const long = "x".repeat(MAX_ATTACHMENT_CHARS + 500);
  const capped = sanitizeAttachments([{ name: "big.txt", text: long }]);
  assert.equal(capped.length, 1);
  assert.equal(capped[0].text.length, MAX_ATTACHMENT_CHARS);
  const many = Array.from({ length: 5 }, (_, i) => ({ name: `f${i}.txt`, text: "hi" }));
  assert.equal(sanitizeAttachments(many).length, MAX_ATTACHMENTS);
  const threeBig = Array.from({ length: 4 }, (_, i) => ({
    name: `big${i}.txt`,
    text: "z".repeat(30_000),
  }));
  const total = sanitizeAttachments(threeBig);
  assert.equal(total.length, MAX_ATTACHMENTS);
  assert.equal(
    total.reduce((sum, a) => sum + a.text.length, 0),
    MAX_TOTAL_ATTACHMENT_CHARS,
  );
});

test("buildAttachmentBlock labels each file", () => {
  assert.equal(buildAttachmentBlock([]), "");
  assert.equal(
    buildAttachmentBlock([{ name: "notes.txt", text: "remember this" }]),
    "The user attached notes.txt:\nremember this",
  );
  assert.equal(
    buildAttachmentBlock([
      { name: "a.txt", text: "one" },
      { name: "b.txt", text: "two" },
    ]),
    "The user attached a.txt:\none\n\nThe user attached b.txt:\ntwo",
  );
});

test("joinPdfPages drops blank pages and joins the rest", () => {
  assert.equal(joinPdfPages(["  hello  ", "", "world  "]), "hello\nworld");
  assert.equal(joinPdfPages([]), "");
});

/** A minimal one-page PDF with computed cross-reference offsets. */
function buildMinimalPdf(text: string): ArrayBuffer {
  const objects: Record<number, string> = {
    1: "<< /Type /Catalog /Pages 2 0 R >>",
    2: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    3: "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    5: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  };
  const stream = `BT /F1 24 Tf 100 700 Td (${text}) Tj ET`;
  objects[4] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let i = 1; i <= 5; i++) {
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += "xref\n0 6\n0000000000 65535 f \n";
  for (let i = 1; i <= 5; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return new TextEncoder().encode(pdf).buffer as ArrayBuffer;
}

test("extractPdfText reads a real one-page PDF", async () => {
  const text = await extractPdfText(buildMinimalPdf("Hello PDF world"));
  assert.match(text, /Hello PDF world/);
});
