// Browser check: opens the site in headless Chrome, screenshots it,
// collects console errors, timing and basic page info, and prints JSON.
//
// Usage (inside the proot Ubuntu container on Android, or anywhere with
// puppeteer-core + a Chrome/Chromium binary):
//   node scripts/browser-check.mjs [url] [outDir]
// CHROME_PATH can point at a specific chrome/headless-shell executable.

import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const url = process.argv[2] ?? "http://localhost:3000";
const outDir = process.argv[3] ?? join(process.cwd(), "browser-shots");
mkdirSync(outDir, { recursive: true });

let puppeteer;
try {
  puppeteer = (await import("puppeteer-core")).default;
} catch {
  puppeteer = (
    await import(
      "/root/browser-tools/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js"
    )
  ).default;
}

function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const roots = ["/root/browsers", join(process.cwd(), ".browsers")];
  const names = ["chrome-headless-shell", "chrome"];
  for (const root of roots) {
    if (!existsSync(root)) continue;
    const stack = [root];
    while (stack.length) {
      const dir = stack.pop();
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (names.includes(entry.name)) return full;
      }
    }
  }
  return null;
}

const executablePath = findChrome();
if (!executablePath) {
  console.error("No Chrome/Chromium found. Install chrome-headless-shell first.");
  process.exit(1);
}

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
});

const stamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
const results = [];

async function check(pathname) {
  const page = await browser.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 300));
  });
  page.on("pageerror", (err) => pageErrors.push(String(err).slice(0, 300)));
  page.on("requestfailed", (req) =>
    failedRequests.push(`${req.method()} ${req.url().slice(0, 160)}`),
  );

  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2 });
  const baseWithSlash = url.endsWith("/") ? url : `${url}/`;
  const target = new URL(`.${pathname}`, baseWithSlash).toString();
  await page.goto(target, { waitUntil: "networkidle2", timeout: 90_000 });

  const info = await page.evaluate(async () => {
    // Idle requestAnimationFrame rate over ~2s (display refresh headroom).
    const fps = await new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      function tick() {
        frames++;
        if (performance.now() - start < 2000) requestAnimationFrame(tick);
        else resolve(Math.round(frames / ((performance.now() - start) / 1000)));
      }
      requestAnimationFrame(tick);
    });
    const nav = performance.getEntriesByType("navigation")[0];
    return {
      title: document.title,
      headings: [...document.querySelectorAll("h1,h2")].slice(0, 5).map((h) => h.textContent.trim()),
      buttons: document.querySelectorAll("button").length,
      links: document.querySelectorAll("a").length,
      textSample: document.body.innerText.slice(0, 400),
      timing: nav
        ? {
            responseEndMs: Math.round(nav.responseEnd),
            domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
            loadMs: Math.round(nav.loadEventEnd),
          }
        : null,
      idleRafFps: fps,
      scrollHeight: document.documentElement.scrollHeight,
    };
  });

  const shot = join(outDir, `${pathname.replaceAll("/", "_") || "root"}_${stamp}.png`);
  await page.screenshot({ path: shot });

  results.push({ url: target, screenshot: shot, ...info, consoleErrors, pageErrors, failedRequests });
  await page.close();
}

await check("/");
await check("/login");

// Logged-in dashboard check (test account from env, see README smoke test).
if (process.env.SMOKE_EMAIL && process.env.SMOKE_PASSWORD) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err).slice(0, 300)));
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2 });
  await page.goto(new URL("/login", url).toString(), { waitUntil: "networkidle2", timeout: 90_000 });
  await page.type("#email", process.env.SMOKE_EMAIL);
  await page.type("#password", process.env.SMOKE_PASSWORD);
  await Promise.all([
    page
      .waitForFunction(() => location.pathname.startsWith("/dashboard"), { timeout: 20_000 })
      .catch(() => null),
    page.click('button[type="submit"]'),
  ]);
  await new Promise((r) => setTimeout(r, 2500));
  const info = await page.evaluate(() => ({
    title: document.title,
    url: location.href,
    headings: [...document.querySelectorAll("h1,h2,h3")].slice(0, 6).map((h) => h.textContent.trim()),
    textSample: document.body.innerText.slice(0, 400),
  }));
  const shot = join(outDir, `dashboard_${stamp}.png`);
  await page.screenshot({ path: shot });
  results.push({ url: info.url, screenshot: shot, ...info, pageErrors: errors });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
