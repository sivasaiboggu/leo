// Screenshot Leo at 1440/768/390 for the wave 8 redesign.
// Usage: node docs/redesign/wave8/shots.mjs <before|after> [baseUrl]
// Before shots come from the wave 7 checkout, whose source is
// identical to the wave 8 base (verified by tree diff); after shots
// come from this checkout. Both serve locally only.
import { chromium } from "playwright-core";
import fs from "node:fs";

const mode = process.argv[2] ?? "after";
const base = process.argv[3] ?? (mode === "before" ? "http://127.0.0.1:3102" : "http://127.0.0.1:3100");
const outDir = "docs/redesign/wave8/screenshots";
fs.mkdirSync(outDir, { recursive: true });
const exe = process.env.HOME + "/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const browser = await chromium.launch({
  executablePath: exe,
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});
const results = [];

async function shot(name, width, height, path, actions, options = {}) {
  const theme = options.theme ?? "light";
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: theme === "dark" ? "dark" : "light",
    reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
  });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem("leo-theme", t);
    } catch {}
  }, theme);
  const page = await ctx.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(`  console error [${name}]:`, msg.text().slice(0, 200));
  });
  page.on("pageerror", (err) => console.log(`  page error [${name}]:`, String(err).slice(0, 200)));
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1200);
  // Wait for the real welcome view, not the loading state: the
  // headline must be on screen before the shot.
  await page
    .waitForFunction(
      () =>
        document.body.innerText.includes("The lamp is on") ||
        document.body.innerText.includes("About Leo") ||
        document.body.innerText.includes("Leo is a quiet assistant"),
      { timeout: 30000 },
    )
    .catch(() => console.log(`  WARN [${name}]: welcome headline never appeared`));
  if (actions) await actions(page);
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => ({
    title: document.title,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    h1: document.querySelector("h1")?.textContent ?? "",
    h2: document.querySelector("h2")?.textContent ?? "",
    bodyText: document.body.innerText.slice(0, 120),
  }));
  const file = `${outDir}/${mode}-${name}.png`;
  await page.screenshot({ path: file });
  results.push({ name, width, file, ...info });
  console.log(name, width, "title=" + JSON.stringify(info.title), "overflowX=" + info.overflowX);
  await ctx.close();
}

const scrollWelcomeTo = (fraction) => async (page) => {
  // The story loads in after the page (dynamic import), so wait until
  // it has grown the page before scrolling, or the scroll clamps to 0.
  await page
    .waitForFunction(
      () => {
        const story = document.querySelector(".lamp-story");
        return story && story.getBoundingClientRect().height > 1000;
      },
      { timeout: 30000 },
    )
    .catch(() => console.log("  WARN: story never grew before scroll"));
  await page.evaluate((f) => {
    const box = document.querySelector("main .min-h-0.flex-1.overflow-y-auto");
    if (box) box.scrollTop = box.scrollHeight * f;
  }, fraction);
  await page.waitForTimeout(1200);
};

// The transcript shot: hold the chat request open so the optimistic
// user message and the thinking state stay on screen for the shot.
// Nothing is saved: the request never answers.
const sendAndHold = async (page) => {
  await page.route("**/api/chat", () => new Promise(() => {}));
  await page.fill('textarea[name="message"]', "What do you remember about me?");
  await page.click('button[aria-label="Send message"]');
  await page.waitForTimeout(900);
};

if (mode === "before") {
  await shot("welcome-1440", 1440, 900, "/", null);
  await shot("welcome-768", 768, 1024, "/", null);
  await shot("welcome-390", 390, 844, "/", null);
} else {
  await shot("welcome-1440", 1440, 900, "/", null);
  await shot("welcome-768", 768, 1024, "/", null);
  await shot("welcome-390", 390, 844, "/", null);
  await shot("chat-mid-1440", 1440, 900, "/", sendAndHold);
  await shot("chat-mid-390", 390, 844, "/", sendAndHold);
  await shot("story-mid-1440", 1440, 900, "/", scrollWelcomeTo(0.55));
  await shot("story-end-1440", 1440, 900, "/", scrollWelcomeTo(1));
  await shot("story-mid-390", 390, 844, "/", scrollWelcomeTo(0.55));
  await shot("story-end-390", 390, 844, "/", scrollWelcomeTo(1));
  await shot("about-1440", 1440, 900, "/about", null);
  await shot("about-390", 390, 844, "/about", null);
  await shot("welcome-dark-1440", 1440, 900, "/", null, { theme: "dark" });
  await shot("welcome-reduced-1440", 1440, 900, "/", null, { reducedMotion: true });
  await shot("welcome-seed7-1440", 1440, 900, "/?dusk=7", null);
}

await browser.close();
fs.writeFileSync(`${outDir}/${mode}-report.json`, JSON.stringify(results, null, 2));
console.log("done", results.length, "shots");
