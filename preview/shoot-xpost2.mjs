import net from "node:net";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

// SOCKS5 relay on a unix socket: every connection is forwarded to the
// Leo production server on 127.0.0.1:3000, whatever hostname was asked for.
// Same method as preview/shoot-xpost.mjs; the audit runtime import path here
// is the live one (/opt/muse/assets/spaces/..., not artifacts/spaces/...).
const SOCK = "/tmp/leo-xpost2-relay/leo-socks.sock";
try { fs.mkdirSync("/tmp/leo-xpost2-relay", { recursive: true }); } catch {}
try { fs.unlinkSync(SOCK); } catch {}
const relay = net.createServer((client) => {
  let stage = 0;
  let buf = Buffer.alloc(0);
  client.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    if (stage === 0) {
      if (buf.length < 2 || buf.length < 2 + buf[1]) return;
      client.write(Buffer.from([0x05, 0x00])); // no auth
      buf = buf.subarray(2 + buf[1]);
      stage = 1;
    }
    if (stage === 1) {
      if (buf.length < 7) return;
      const atyp = buf[3];
      let off;
      if (atyp === 1) off = 4 + 4;
      else if (atyp === 3) off = 5 + buf[4];
      else if (atyp === 4) off = 4 + 16;
      else { client.destroy(); return; }
      if (buf.length < off + 2) return;
      stage = 2;
      const upstream = net.connect(3000, "127.0.0.1", () => {
        client.write(Buffer.from([0x05, 0x00, 0x00, 0x01, 127, 0, 0, 1, 0, 0]));
        upstream.pipe(client);
        client.pipe(upstream);
        if (buf.length > off + 2) upstream.write(buf.subarray(off + 2));
      });
      upstream.on("error", () => client.destroy());
      client.on("error", () => upstream.destroy());
    }
  });
  client.on("error", () => {});
});
await new Promise((resolve) => relay.listen(SOCK, resolve));
console.log("relay listening on", SOCK);

const audit = await import(
  pathToFileURL("/opt/muse/assets/spaces/ts-runtime/dist/playwright-audit.js").href
);
const playwright = await audit.loadPlaywright();
const executablePath = audit.findSystemChrome();
const launchOptions = audit.buildLaunchOptions(executablePath, `socks5:${SOCK}`, null, null, [
  "/tmp/leo-xpost2-smoke",
]);
launchOptions.args.push("--unsafely-treat-insecure-origin-as-secure=http://leo.test:3000");
const browser = await playwright.chromium.launch(launchOptions);
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await context.grantPermissions(["clipboard-read", "clipboard-write"]);
const page = await context.newPage();

const out = "/home/hatch/workspace/projects/leo/preview";
const results = [];
function check(name, ok, extra = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
}
let chatBody = null;
page.on("request", (req) => {
  if (req.url().includes("/api/chat") && req.method() === "POST") {
    try { chatBody = req.postDataJSON(); } catch { chatBody = null; }
  }
});

try {
  await page.goto("http://leo.test:3000/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "New chat" }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(1500);
  check("page renders", true);
  check(
    "seeded conversations in sidebar",
    (await page.getByText("Grocery planning").count()) > 0 &&
      (await page.getByText("Work notes").count()) > 0,
  );
  // Search: message match with snippet, then open it. The chat screenshot
  // is taken with the search filled, so the "In messages" section and the
  // snippet are visible in the shot: that is the point of this run.
  await page.getByLabel("Search chats").fill("quarterly");
  await page.getByText("In messages").waitFor({ timeout: 5000 });
  check("server message search finds a match", true);
  check(
    "search snippet shows the match",
    (await page.getByText("The quarterly report is due Friday").count()) > 0,
  );
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/leo-xpost2-1-chat.png` });
  await page.getByText("The quarterly report is due Friday").click();
  await page.waitForTimeout(500);
  check(
    "search result opens the conversation",
    (await page.locator("h1", { hasText: "Work notes" }).count()) > 0,
  );
  await page.getByLabel("Search chats").fill("");

  // Rename through the pencil button.
  await page.getByRole("button", { name: "Rename Grocery planning" }).click();
  await page.getByLabel("Rename chat").fill("Renamed by smoke");
  await page.keyboard.press("Enter");
  await page.getByText("Renamed by smoke").waitFor({ timeout: 5000 });
  check("inline rename updates the sidebar", true);
  const renamed = await page.evaluate(async () => {
    const res = await fetch("/api/conversations");
    const data = await res.json();
    return data.conversations.some((c) => c.title === "Renamed by smoke");
  });
  check("rename persisted in the database", renamed);

  // Header model picker. Exact match: the composer also has model chips
  // whose labels contain "model".
  await page.getByLabel("Model", { exact: true }).selectOption("20b");
  await page.waitForTimeout(400);
  const model = await page.evaluate(async () => {
    const res = await fetch("/api/settings");
    return (await res.json()).settings.model;
  });
  check("header model picker saves the model", model === "openai/gpt-oss-20b", model);

  // Voice: headless Chromium has SpeechRecognition, but starting it fails
  // (no mic or speech service), so the plain failure note shows.
  await page.getByRole("button", { name: "Dictate with voice" }).click();
  await page
    .getByText("Voice input did not work here. Try typing your question instead.")
    .waitFor({ timeout: 8000 });
  check("mic reports a failed start plainly", true);

  // Voice: with the API removed, the unsupported-browser note shows.
  await page.addInitScript(() => {
    try {
      Object.defineProperty(window, "SpeechRecognition", { value: undefined, configurable: true });
    } catch {}
    try {
      Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined, configurable: true });
    } catch {}
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "New chat" }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(1200);
  const apiGone = await page.evaluate(
    () =>
      typeof window.SpeechRecognition === "undefined" &&
      typeof window.webkitSpeechRecognition === "undefined",
  );
  if (apiGone) {
    await page.getByRole("button", { name: "Dictate with voice" }).click();
    await page.getByText("Voice input is not supported in this browser. Try Chrome.").waitFor({ timeout: 5000 });
    check("mic shows the unsupported-browser note", true);
  } else {
    check("mic shows the unsupported-browser note", false, "could not remove the API in this browser");
  }

  // Attach a real PDF and a real text file, then stop a reply mid-flight.
  await page.route("**/api/chat", async (route) => {
    await new Promise((r) => setTimeout(r, 3000));
    try {
      await route.continue();
    } catch {
      // The request was aborted by the stop button; nothing left to do.
    }
  });
  await page
    .locator('input[aria-label="Attach files"]')
    .setInputFiles(["/tmp/leo-xpost2-smoke/smoke.pdf", "/tmp/leo-xpost2-smoke/notes.txt"]);
  // Exact text: the chip name is exactly the file name, while a failure
  // note would read "Could not read smoke.pdf." and must not match.
  await page.getByText("smoke.pdf", { exact: true }).waitFor({ timeout: 10000 });
  await page.getByText("notes.txt", { exact: true }).waitFor({ timeout: 5000 });
  check("PDF and text file attach and show chips", true);
  await page.getByRole("textbox", { name: "Message" }).fill("What is in this file?");
  await page.getByRole("button", { name: "Send message" }).click();
  await page.getByRole("button", { name: "Stop reply" }).waitFor({ timeout: 5000 });
  check("stop button replaces send while streaming", true);
  await page.getByRole("button", { name: "Stop reply" }).click();
  await page.waitForTimeout(600);
  check(
    "stop drops the pending reply",
    (await page.getByText("Thinking…").count()) === 0,
  );
  await page.unroute("**/api/chat");
  const pdfAttachment = chatBody?.attachments?.find((a) => a.name === "smoke.pdf");
  const txtAttachment = chatBody?.attachments?.find((a) => a.name === "notes.txt");
  check(
    "attached PDF text reached the API",
    !!pdfAttachment &&
      typeof pdfAttachment.text === "string" &&
      pdfAttachment.text.includes("Hello PDF world"),
    pdfAttachment ? pdfAttachment.text.slice(0, 80) : "no PDF attachment captured",
  );
  check(
    "attached text file reached the API",
    !!txtAttachment &&
      typeof txtAttachment.text === "string" &&
      txtAttachment.text.includes("Shopping list for the week"),
    txtAttachment ? txtAttachment.text.slice(0, 80) : "no text attachment captured",
  );

  // Send again without the delay: the server has no key, so the key banner shows.
  // The composer cleared itself after the first send, so type again first.
  chatBody = null;
  await page.getByRole("textbox", { name: "Message" }).fill("Hello again");
  await page.getByRole("button", { name: "Send message" }).click();
  await page.getByText("Add GROQ_API_KEY to your .env file and restart Leo").waitFor({ timeout: 10000 });
  check("missing-key banner shows cleanly instead of a crash", true);

  // Copy an assistant reply. The mic test reloaded the page, so open the
  // conversation first.
  const clipboard = await page.evaluate(() => !!navigator.clipboard);
  check("clipboard API available in this origin", clipboard);
  await page.getByRole("button", { name: "Work notes" }).first().click();
  await page.getByText("Noted. The quarterly report is due Friday.").waitFor({ timeout: 5000 });
  await page.getByRole("button", { name: "Copy reply" }).first().click();
  try {
    await page.getByText("Copied").first().waitFor({ timeout: 3000 });
    check("copy button confirms with Copied", true);
  } catch {
    check("copy button confirms with Copied", false, "clipboard write did not confirm");
  }

  // Shortcuts: Ctrl/Cmd+K focuses search, Ctrl/Cmd+Shift+O starts a new chat.
  // Shortcuts are ignored while typing, so leave the search box first.
  await page.keyboard.press("Control+k");
  await page.waitForTimeout(300);
  const focusedSearch = await page.evaluate(
    () => document.activeElement?.getAttribute("aria-label") === "Search chats",
  );
  check("Ctrl+K focuses the search box", focusedSearch);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  await page.keyboard.press("Control+Shift+o");
  await page.waitForTimeout(500);
  check(
    "Ctrl+Shift+O starts a new chat",
    (await page.locator("h1", { hasText: "New chat" }).count()) > 0,
  );

  // Memory panel.
  await page.getByRole("button", { name: "Memory" }).click();
  await page.getByLabel("Close memory").waitFor({ timeout: 5000 });
  check("memory panel shows the saved fact", (await page.getByText("I am from Gooty").count()) > 0);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/leo-xpost2-2-memory.png` });
  await page.getByLabel("Close memory").click();
  await page.waitForTimeout(400);

  // Settings modal.
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Close settings").waitFor({ timeout: 5000 });
  check(
    "settings shows model and theme choices",
    (await page.getByText("Model").count()) > 0 && (await page.getByText("Theme").count()) > 0,
  );
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/leo-xpost2-3-settings.png` });
  await page.getByLabel("Close settings").click();
  await page.waitForTimeout(400);

  // Mobile: open the sidebar drawer so the search box and the conversation
  // list are visible in the phone shot, not just the empty chat.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Open chats" }).click();
  // Two search inputs exist in the DOM at this width (the hidden desktop
  // sidebar and the open drawer), so wait for the visible one.
  await page.locator('input[aria-label="Search chats"]:visible').waitFor({ timeout: 5000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/leo-xpost2-4-mobile.png` });
  check("mobile view renders", true);

  // System theme follows the device.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => window.localStorage.setItem("leo-theme", "system"));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "New chat" }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(1200);
  const dark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
  check("system theme turns dark with a dark device", dark);
} catch (error) {
  console.log("SMOKE ERROR", String(error).slice(0, 500));
  results.push({ name: "smoke script completed", ok: false });
} finally {
  await browser.close();
  relay.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} smoke checks passed`);
if (failed.length > 0) {
  console.log("failed:", failed.map((f) => f.name).join("; "));
  process.exit(1);
}
console.log("done");
