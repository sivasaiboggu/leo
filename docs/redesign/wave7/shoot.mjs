// Screenshot Leo at 1440/768/390. Usage: node shoot.mjs <baseUrl> <outDir> <prefix>
import { chromium } from "playwright-core";
import fs from "node:fs";

const [base, outDir, prefix] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const exe = process.env.HOME + "/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const results = [];

async function shot(name, width, height, path, actions, theme = "light") {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: theme === "dark" ? "dark" : "light",
  });
  await ctx.addInitScript((t) => { try { localStorage.setItem("leo-theme", t); } catch {} }, theme);
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(900);
  // Let the history load before shooting, so the first shot of a run
  // is not caught on "Loading chats…", and the welcome entrance has
  // time to settle.
  await page.waitForFunction(
    () => !document.body.innerText.includes("Loading chats"),
    { timeout: 8000 },
  ).catch(() => {});
  if (actions) await actions(page);
  await page.waitForTimeout(700);
  const info = await page.evaluate(() => ({
    title: document.title,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    h1: document.querySelector("h1")?.textContent ?? "",
    bodyText: document.body.innerText.slice(0, 120),
  }));
  const file = `${outDir}/${prefix}-${name}.png`;
  await page.screenshot({ path: file });
  results.push({ name, width, file, ...info });
  console.log(name, width, "title=" + JSON.stringify(info.title), "overflowX=" + info.overflowX);
  await ctx.close();
}

const clickText = (label) => async (page) => {
  await page.getByRole("button", { name: label }).first().click();
  await page.waitForTimeout(600);
};

await shot("welcome-1440", 1440, 900, "/", null);
await shot("welcome-390", 390, 844, "/", null);
await shot("welcome-768", 768, 1024, "/", null);
await shot("chat-1440", 1440, 900, "/?chat=conv-gooty-weekend", null);
await shot("chat-390", 390, 844, "/?chat=conv-gooty-weekend", null);
await shot("memory-chat-1440", 1440, 900, "/?chat=conv-remember-me", null);
await shot("settings-1440", 1440, 900, "/", clickText("Settings"));
await shot("memory-panel-1440", 1440, 900, "/", clickText("Memory"));
await shot("drawer-390", 390, 844, "/", clickText("Open chats"));
await shot("chat-dark-1440", 1440, 900, "/?chat=conv-gooty-weekend", null, "dark");
await browser.close();
fs.writeFileSync(`${outDir}/${prefix}-report.json`, JSON.stringify(results, null, 2));
console.log("done", results.length, "shots");
