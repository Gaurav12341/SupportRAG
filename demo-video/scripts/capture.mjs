// Records the real SupportRAG UI in one continuous session:
//   1) guest asks a question whose steps cite two different docs
//   2) guest asks the kubectl question (public docs only -> thin answer from a Stack Overflow thread)
//   3) sign in as the demo member (real login form), ask the same question (reads the locked official doc)
//   4) member asks a question no document answers -> "No documented fix found"
// Output: public/footage/session.webm + marks.json (ms since recording start) + scratch/*.png
// Needs: API :8000, web :3000, scratch/demo_member.txt (user\npassword, git-ignored), PLAYWRIGHT_BROWSERS_PATH=./.pw
import { chromium } from "playwright-core";
import fs from "node:fs";

const exe = "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe";
const Q1 = "My Kubernetes Service has no endpoints. How do I debug it?";
const QR = "kubectl works from the control-plane host but times out from my laptop. What should I check?";
const QN = "How do I configure PgBouncer transaction pooling in front of PostgreSQL?";
const [USER, PASS] = fs.readFileSync("scratch/demo_member.txt", "utf8").trim().split(/\s+/);

fs.mkdirSync("public/footage", { recursive: true });
fs.mkdirSync("scratch", { recursive: true });
for (const f of fs.readdirSync("public/footage")) if (f.endsWith(".webm")) fs.rmSync(`public/footage/${f}`);

const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  recordVideo: { dir: "public/footage", size: { width: 1600, height: 900 } },
});
// dev-only Next.js overlay must not appear in the demo
await ctx.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = "nextjs-portal{display:none !important}";
    document.head.appendChild(s);
  });
});
const page = await ctx.newPage();
const t0 = Date.now();
const marks = {};
const mark = (k) => {
  marks[k] = Date.now() - t0;
  console.log(`[${(marks[k] / 1000).toFixed(1)}s] ${k}`);
};

async function ask(q, tag) {
  const box = page.locator("textarea").first();
  await box.click();
  mark(`${tag}_type_start`);
  await box.pressSequentially(q, { delay: 38 });
  await page.waitForTimeout(450);
  mark(`${tag}_send`);
  const resp = page.waitForResponse((r) => r.url().includes("/ask") && r.request().method() === "POST", { timeout: 150000 });
  await box.press("Enter");
  await resp;
  mark(`${tag}_answer`);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `scratch/${tag}_answer.png` });
  mark(`${tag}_done`);
}

await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
mark("loaded");
await page.waitForTimeout(1000);

await ask(Q1, "q1"); // guest, multi-source
await page.waitForTimeout(900);

await page.getByRole("button", { name: /New conversation/ }).click();
await page.waitForTimeout(700);
await ask(QR, "q2"); // guest, public docs only
await page.waitForTimeout(900);

// real sign-in through the login form
mark("login_start");
await page.getByRole("link", { name: "Sign in" }).first().click();
await page.waitForURL("**/login");
await page.waitForTimeout(700);
const user = page.locator("input").first();
await user.click();
await user.pressSequentially(USER, { delay: 55 });
const pw = page.locator('input[type="password"]');
await pw.click();
await pw.pressSequentially(PASS, { delay: 45 });
await page.waitForTimeout(350);
mark("login_submit");
await page.locator("button.btn-primary").click();
await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
await page.waitForSelector("textarea");
await page.waitForTimeout(1500);
mark("login_done");
await page.screenshot({ path: "scratch/after_login.png" });

await ask(QR, "q3"); // member, same question
await page.waitForTimeout(900);
await ask(QN, "q4"); // member, nothing documents this
await page.waitForTimeout(1200);
mark("end");

await ctx.close(); // flushes the video file
await browser.close();
const vid = fs.readdirSync("public/footage").find((f) => f.endsWith(".webm"));
fs.renameSync(`public/footage/${vid}`, "public/footage/session.webm");
fs.writeFileSync("public/footage/marks.json", JSON.stringify({ ...marks, q1: Q1, q2: QR, q4: QN }, null, 2));
console.log("saved public/footage/session.webm");
