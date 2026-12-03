// Renders public/og.png (1200x630) from profile data using the installed Playwright Chromium.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const profile = JSON.parse(readFileSync("src/data/profile.json", "utf8"));
const abs = (p) => pathToFileURL(p).href;

const html = `<!doctype html><html><head><style>
@font-face{font-family:SS4;src:url(${abs(
  "node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2",
)});font-weight:200 900}
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#f7f5ef;color:#181a18;
font-family:SS4,Georgia,serif;display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px}
.bar{width:96px;height:6px;background:#0f4c5c;margin-bottom:36px}
h1{font-size:76px;line-height:1.05;margin:0 0 20px;font-weight:600;letter-spacing:-0.02em}
.role{font-family:system-ui,sans-serif;font-size:28px;color:#4d534f;margin:0}
.areas{font-size:32px;line-height:1.4;color:#0f4c5c;margin:0}
</style></head><body>
<div><div class="bar"></div><h1>${profile.name}</h1>
<p class="role">${profile.role.split(",")[0]} &middot; ${profile.institution}</p></div>
<p class="areas">Hybrid energy storage &middot; Intelligent control<br/>Digital twins &middot; Embedded systems</p>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "public/og.png" });
await browser.close();
console.log("wrote public/og.png");
