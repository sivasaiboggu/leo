import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

const fixture = { pagesRead: 0, destroyed: false, fail: false };
const fixtureKey = Symbol.for("leo.pdf-loader.test");
Object.defineProperty(globalThis, fixtureKey, { value: fixture });

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier !== "pdfjs-dist/legacy/build/pdf.mjs") return nextResolve(specifier, context);
    const source = `
      const fixture = globalThis[Symbol.for("leo.pdf-loader.test")];
      export function getDocument() {
        return {
          promise: Promise.resolve({
            numPages: 3,
            async getPage() {
              fixture.pagesRead++;
              if (fixture.fail) throw new Error("Page failed");
              return { getTextContent: async () => ({ items: [{ str: "a".repeat(20000) }] }) };
            },
          }),
          async destroy() { fixture.destroyed = true; },
        };
      }
    `;
    return { url: "data:text/javascript," + encodeURIComponent(source), shortCircuit: true };
  },
});

const { extractPdfText } = await import("../src/lib/attachments.ts");

test("PDF extraction stops reading pages when it reaches the text cap", async () => {
  assert.equal((await extractPdfText(new ArrayBuffer(0))).length, 20_000);
  assert.equal(fixture.pagesRead, 1);
});

test("PDF extraction destroys the loader when reading a page fails", async () => {
  fixture.fail = true;
  fixture.destroyed = false;
  await assert.rejects(extractPdfText(new ArrayBuffer(0)), /Page failed/);
  assert.equal(fixture.destroyed, true);
});
