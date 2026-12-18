// Starts the built VS Code's own web server with a throwaway profile, opens it in headless
// Chrome and measures the Activity Bar: the size of its icons as drawn, the bar's width and
// the items' height, and opens a view by clicking an icon with a real mouse event. The
// workbench is the same code as in the desktop app.
//
//   node activity-icon-size.mjs stock    without the setting, the icons and the bar keep their default sizes  (guard)
//   node activity-icon-size.mjs big      workbench.activityBar.iconSize 36: bigger icons, the bar grows to fit, clicks work, a change applies live  (proof)
//   node activity-icon-size.mjs compact  with the Compact activity bar, the setting still sets the icon size, and the bar fits it  (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["stock", "big", "compact"].includes(mode)) {
  console.error("usage: node activity-icon-size.mjs stock|big|compact");
  process.exit(2);
}
const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "ai-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ai-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
const work = path.join(dir, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
fs.writeFileSync(path.join(work, "hello.txt"), "hello from the editor\n");
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden", "chat.disableAIFeatures": true,
  // shows in the page title once the settings, which come from the server, have arrived
  "window.title": "activity-icon-size-check ${activeEditorShort}",
};
const MORE = {
  stock: {},
  big: { "workbench.activityBar.iconSize": 36 },
  compact: { "workbench.activityBar.compact": true, "workbench.activityBar.iconSize": 30 },
}[mode];
const write = (more = {}) => fs.writeFileSync(settings, JSON.stringify({ ...base, ...more }));
write(MORE);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "hello.txt");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");



const box = (selector) => js(`(() => { const e = ${selector}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
const mouse = async (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
const click = async (b) => { const x = b.x + b.w / 2, y = b.y + b.h / 2; await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };
// the Activity Bar as drawn: its width, and for each view icon the glyph's font size, the item's box and the label's box
const measure = () => js(`(() => {
  const bar = document.querySelector(".part.activitybar"); if (!bar) return null;
  const items = [...bar.querySelectorAll(".composite-bar .action-item")].filter(i => i.getBoundingClientRect().height > 0);
  if (!items.length) return null;
  return { bar: Math.round(bar.getBoundingClientRect().width), items: items.map(i => { const a = i.querySelector(".action-label"); const r = i.getBoundingClientRect(), l = a.getBoundingClientRect();
    return { name: (i.querySelector("a")?.getAttribute("aria-label") || "").split(" (")[0], font: parseFloat(getComputedStyle(a).fontSize), h: Math.round(r.height), w: Math.round(r.width), lw: Math.round(l.width), lh: Math.round(l.height) }; }) };
})()`);
const ready = () => until("the window did not get its settings", 60, async () => (await js("document.title"))?.startsWith("activity-icon-size-check") && (await measure()));
const explorerFont = (m) => m.items.find((i) => i.name.startsWith("Explorer"))?.font;

await ready();
await sleep(1500);
const m = await measure();
const fonts = [...new Set(m.items.map((i) => i.font))];
const desc = JSON.stringify({ bar: m.bar, items: m.items.map((i) => `${i.name}:${i.font}px ${i.w}x${i.h}`) });

if (mode === "stock") {
  if (fonts.length !== 1 || fonts[0] !== 24) await fail("without the setting the icons should be 24px, as in VS Code: " + desc);
  if (m.bar > 48) await fail("without the setting the bar should keep its default width: " + desc);
  console.log("OK: without the setting, the Activity Bar icons stay 24px and the bar keeps its width");
  await end(0);
}

const want = mode === "big" ? 36 : 30;
if (fonts.length !== 1 || fonts[0] !== want) await fail(`the icons should be ${want}px: ` + desc);
for (const i of m.items) {
  if (i.h < want + 4 || i.w < want + 4) await fail(`the item ${i.name} is too small for a ${want}px icon: ` + desc);
  if (i.lw > i.w || i.lh > i.h) await fail(`the icon of ${i.name} does not fit its item: ` + desc);
}
if (m.bar < want + 8) await fail(`the bar is too narrow for ${want}px icons: ` + desc);

// a click on a big icon opens its view
const search = await until("no Search icon", 20, () => box(`[...document.querySelectorAll(".part.activitybar .composite-bar .action-item")].find(e => (e.querySelector("a")?.getAttribute("aria-label") || "").startsWith("Search"))`));
await click(search);
await until("clicking the Search icon did not open Search", 20, async () => (await js(`document.querySelector(".part.sidebar .composite.title h2")?.textContent?.trim().toUpperCase() ?? ""`))?.startsWith("SEARCH"));

if (mode === "big") {
  // a change applies without a reload
  write({ ...MORE, "workbench.activityBar.iconSize": 28 });
  await until("changing the setting to 28 did not change the icons", 30, async () => explorerFont(await measure()) === 28);
  write({ ...MORE, "workbench.activityBar.iconSize": 0 });
  await until("setting it back to 0 did not bring back the 24px icons", 30, async () => explorerFont(await measure()) === 24);
  const back = await measure();
  if (back.bar > 48) await fail("with the setting at 0 the bar should be back to its default width: " + JSON.stringify(back));
  console.log("OK: workbench.activityBar.iconSize 36 draws 36px Activity Bar icons, the bar and its items grow to fit, a click opens the view, and changes apply live (28, then 0 for the default)");
} else {
  console.log("OK: with the Compact Activity Bar, workbench.activityBar.iconSize still sets the icon size (30px) and the bar fits it");
}
await end(0);
