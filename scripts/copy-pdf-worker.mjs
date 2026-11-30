// Copy pdf.js's worker into public/ so the browser can load it from Leo
// itself. pdfjs-dist needs a worker file at runtime; the worker is a
// generated copy of the installed pdfjs-dist file, never committed, and
// nothing is fetched from a CDN. Runs on install (postinstall) and can be
// run by hand after a fresh checkout.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.min.mjs");
const to = join(root, "public", "pdf.worker.mjs");

if (!existsSync(from)) {
  console.error(`pdf.js worker not found at ${from}. Run npm install first.`);
  process.exit(1);
}
mkdirSync(dirname(to), { recursive: true });
copyFileSync(from, to);
console.log(`Copied pdf.js worker to ${to}`);
