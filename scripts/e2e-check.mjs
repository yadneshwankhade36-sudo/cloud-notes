// Sequential end-to-end check in headless Chrome: register, note lifecycle,
// settings, and back-button behaviour after login/logout.
// Usage: SMOKE_BASE=http://localhost:3000 node scripts/e2e-check.mjs

import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.SMOKE_BASE ?? "http://localhost:3000";
const OUT = join(process.cwd(), "browser-shots");
mkdirSync(OUT, { recursive: true });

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
  const roots = ["/root/browsers", join(process.cwd(), ".browsers")];
  const names = ["chrome-headless-shell", "chrome"];
  for (const root of roots) {
    const stack = [root];
    while (stack.length) {
      const dir = stack.pop();
      let entries;
      try {
        entries = awaitImportFsReaddir(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (names.includes(entry.name)) return full;
      }
    }
  }
  return null;
}
import { readdirSync as awaitImportFsReaddir } from "node:fs";

const executablePath = process.env.CHROME_PATH ?? findChrome();
if (!executablePath) {
  console.error("No Chrome/Chromium found.");
  process.exit(1);
}

const uniq = Date.now().toString(36);
const email = `e2e-${uniq}@example.com`;
const password = "Test@1234";
const title = `E2E Title ${uniq}`;
const marker = `uniq${uniq}`;

const results = [];
function step(name, ok, detail = "") {
  results.push({ step: name, ok: Boolean(ok), detail: String(detail).slice(0, 220) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 200));
});
await page.setViewport({ width: 1280, height: 800 });

const bodyText = () => page.evaluate(() => document.body.innerText);
const waitText = (text, timeout = 15000) =>
  page
    .waitForFunction((t) => document.body.innerText.includes(t), { timeout }, text)
    .then(() => true)
    .catch(() => false);
const waitUrl = (substr, timeout = 20000) =>
  page
    .waitForFunction((s) => location.pathname.includes(s), { timeout }, substr)
    .then(() => true)
    .catch(() => false);

async function clickText(text, selector = "button, a") {
  return page.evaluate(
    (t, sel) => {
      const els = [...document.querySelectorAll(sel)];
      const el = els.find(
        (e) => e.textContent.trim().includes(t) && e.offsetParent !== null,
      );
      if (!el) return false;
      el.scrollIntoView({ block: "center" });
      el.click();
      return true;
    },
    text,
    selector,
  );
}

async function shot(name) {
  await page.screenshot({ path: join(OUT, `e2e-${name}.png`) });
}

// ---- 1. Landing + public pages -------------------------------------------
await page.goto(`${BASE}/`, { waitUntil: "networkidle2", timeout: 60_000 });
step("landing loads", (await bodyText()).includes("Write once"), page.title());

for (const [path, needle] of [
  ["/about", "About Cloud Notes"],
  ["/faq", "Frequently asked questions"],
  ["/privacy", "Privacy Policy"],
  ["/guides", "Guides"],
  ["/contact", "Contact us"],
  ["/guides/how-cloud-sync-works", "How cloud sync actually works"],
  ["/guides/note-taking-tips", "note-taking habits"],
]) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle2", timeout: 60_000 });
  step(`page ${path}`, (await bodyText()).includes(needle));
}

// ---- 2. Register validation (mismatched passwords) ------------------------
await page.goto(`${BASE}/register`, { waitUntil: "networkidle2" });
await page.type("#name", "E2E Tester");
await page.type("#email", email);
await page.type("#password", password);
await page.type("#confirmPassword", "Different@999");
await clickText("Create account");
step(
  "register mismatch error",
  await waitText("Passwords do not match", 8000),
);

// ---- 3. Register correctly -------------------------------------------------
await page.evaluate(() => {
  const el = document.querySelector("#confirmPassword");
  if (el) {
    el.focus();
    el.select();
  }
});
await page.keyboard.type(password);
await clickText("Create account");
const landedDashboard = (await waitUrl("/dashboard", 25_000)) && (await waitText(title === "" ? "x" : "Welcome back", 15_000));
step("register lands on dashboard", landedDashboard, page.url());
await shot("dashboard-after-register");

// ---- 4. Create + autosave ---------------------------------------------------
await clickText("New note");
const editorOpen = await page
  .waitForFunction(() => document.querySelector("#note-title"), { timeout: 10000 })
  .then(() => true)
  .catch(() => false);
step("editor opens", editorOpen);
if (editorOpen) {
  await page.type("#note-title", title);
  await page.type("#note-content", `hello ${marker} world`);
  const saved = await page
    .waitForFunction(
      () => document.querySelector('[role="status"]')?.textContent.includes("Saved"),
      { timeout: 20000 },
    )
    .then(() => true)
    .catch(() => false);
  step("autosave shows Saved", saved);
  await shot("editor-saved");
  // Close editor via Notes back button
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll("button")];
    const b = btns.find((x) => x.textContent.trim().includes("Notes"));
    b?.click();
  });
  await new Promise((r) => setTimeout(r, 1200));
}
step("note visible in grid", (await bodyText()).includes(title));

// ---- 5. Pin ------------------------------------------------------------------
await page.evaluate(() => document.querySelector('button[aria-label="Pin note"]')?.click());
step("pin shows Pinned badge", await waitText("Pinned", 10000));

// ---- 6. Search ---------------------------------------------------------------
await page.type('input[placeholder="Search notes…"]', marker);
await new Promise((r) => setTimeout(r, 1200));
step("search finds note", (await bodyText()).includes(title));
await page.evaluate(() => document.querySelector('button[aria-label="Clear search"]')?.click());
await new Promise((r) => setTimeout(r, 1200));

// ---- 7. Archive / unarchive ---------------------------------------------------
async function cardMenuClick(itemText) {
  await page.evaluate(() => document.querySelector('button[aria-label^="More options"]')?.click());
  await new Promise((r) => setTimeout(r, 500));
  const ok = await page.evaluate((t) => {
    const items = [...document.querySelectorAll('[role="menuitem"]')];
    const el = items.find((e) => e.textContent.trim().includes(t));
    if (!el) return false;
    el.click();
    return true;
  }, itemText);
  await new Promise((r) => setTimeout(r, 1300));
  return ok;
}

step("archive via menu", await cardMenuClick("Archive"));
step("archived note leaves All", !(await bodyText()).includes(title));
await clickText("Archived");
step("note in Archived view", await waitText(title, 10000));
await cardMenuClick("Unarchive");
await clickText("All Notes");
step("unarchived back in All", await waitText(title, 10000));

// ---- 8. Delete -> Trash -> Restore ---------------------------------------------
await cardMenuClick("Delete");
step("deleted note leaves All", !(await bodyText()).includes(title));
await clickText("Trash");
step("note in Trash view", await waitText(title, 10000));
await cardMenuClick("Restore");
await clickText("All Notes");
step("restored back in All", await waitText(title, 10000));

// ---- 9. Delete permanently ------------------------------------------------------
await cardMenuClick("Delete");
await clickText("Trash");
await waitText(title, 10000);
await cardMenuClick("Delete permanently");
const modalShown = await waitText("Delete permanently?", 10000).catch(() => false);
step("permanent-delete confirm modal", modalShown);
await clickText("Delete forever");
await new Promise((r) => setTimeout(r, 1500));
step("note permanently gone", !(await bodyText()).includes(title));

// ---- 10. Settings modal ----------------------------------------------------------
await clickText("Settings");
const settingsShown = await waitText("Signed in as", 10000).catch(() => false);
step("settings opens", settingsShown);
await page.evaluate(() => document.querySelector('button[aria-label="Close settings"]')?.click());
await new Promise((r) => setTimeout(r, 600));

// ---- 11. Back button while logged in ----------------------------------------------
await page.goBack().catch(() => null);
await new Promise((r) => setTimeout(r, 1500));
const backUrl1 = page.url();
const backText1 = await bodyText().catch(() => "");
step("BACK while logged in (observation)", true, `url=${backUrl1} dashboardVisible=${backText1.includes("Welcome back")}`);
await shot("back-while-loggedin");
await page.goForward().catch(() => null);
await new Promise((r) => setTimeout(r, 1500));

// ---- 12. Logout, then BACK (the suspected issue) -----------------------------------
await clickText("Sign out");
const afterLogout = await waitUrl("/login", 20000);
step("logout lands on login", afterLogout, page.url());
await page.goBack().catch(() => null);
await new Promise((r) => setTimeout(r, 2500));
const backUrl2 = page.url();
const backText2 = await bodyText().catch(() => "");
step(
  "BACK after logout (observation): dashboard cached?",
  true,
  `url=${backUrl2} seesDashboard=${backText2.includes("Welcome back") && !backText2.includes("Sign in to see")}`,
);
await shot("back-after-logout");
await new Promise((r) => setTimeout(r, 2500));
step("BACK after logout settles to login?", page.url().includes("/login"), page.url());
await page.reload({ waitUntil: "networkidle2" }).catch(() => null);
await new Promise((r) => setTimeout(r, 1200));
step("reload after logout-back lands login", page.url().includes("/login"), page.url());

// ---- 13. Direct /dashboard while logged out -----------------------------------------
await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle2" }).catch(() => null);
await new Promise((r) => setTimeout(r, 1500));
step("direct /dashboard logged-out redirects to login", page.url().includes("/login"), page.url());

step("no page errors overall", errors.length === 0, errors.slice(0, 3).join(" | "));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify({ total: results.length, failed: failed.length, results }, null, 2));
