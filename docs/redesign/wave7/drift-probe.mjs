// Probe the lamplight drift live: sample the drift span's transform and
// opacity, and report the reduced-motion media state. Usage:
// node docs/redesign/wave7/drift-probe.mjs <baseUrl>
import { chromium } from "playwright-core";

const [base] = process.argv.slice(2);
const exe = process.env.HOME + "/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(base + "/", { waitUntil: "commit", timeout: 30000 });
await page.waitForSelector("h2");
for (let i = 0; i < 16; i++) {
  const state = await page.evaluate(() => {
    const el = document.querySelector(".lamplight-drift");
    if (!el) return { missing: true };
    const cs = getComputedStyle(el);
    return {
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      animationName: cs.animationName,
      animationDuration: cs.animationDuration,
      animationDelay: cs.animationDelay,
      transform: cs.transform,
      opacity: cs.opacity,
    };
  });
  console.log(i * 200, "ms", JSON.stringify(state));
  await page.waitForTimeout(200);
}
await browser.close();
