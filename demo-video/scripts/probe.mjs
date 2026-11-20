import { chromium } from "playwright-core";
const exe = "node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe";
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
console.log("url:", page.url());
await page.screenshot({ path: "scratch/guest_home.png" });
console.log(await page.title());
await browser.close();
