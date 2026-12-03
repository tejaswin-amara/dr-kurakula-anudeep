// Renders public/og.png (1200x630) and public/apple-touch-icon.png (180x180) with the installed
// Playwright Chromium. Fonts come from node_modules/@fontsource-variable; colours are the tokens
// in src/styles/global.css (scope panel, signal-trace, amber-trace, paper).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const profile = JSON.parse(readFileSync("src/data/profile.json", "utf8"));
// Data URLs: a page built with setContent() may not load file:// resources.
const font = (pkg, file) =>
  `data:font/woff2;base64,${readFileSync(resolve("node_modules/@fontsource-variable", pkg, "files", file)).toString("base64")}`;

const C = {
  scope: "#0b2a30",
  scope2: "#0e333a",
  signal: "#2bb3c6",
  amber: "#e7a93b",
  paper: "#f5f7f6",
  muted: "#a9c6c9",
};

const fontFaces = `
@font-face{font-family:Fraunces;src:url(${font("fraunces", "fraunces-latin-soft-normal.woff2")}) format("woff2");font-weight:100 900}
@font-face{font-family:Geist;src:url(${font("geist", "geist-latin-wght-normal.woff2")}) format("woff2");font-weight:100 900}`;

const role = `${profile.role.split(",")[0]}, ECE, KL University`;

// Battery (cyan) and supercapacitor (amber) wired in parallel, drawn as a schematic.
const motif = `<svg width="400" height="330" viewBox="0 0 400 330" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g stroke="${C.signal}" stroke-width="5">
    <path d="M20 40H380M20 290H380"/>
    <path d="M130 40V95M130 235V290"/>
    <path d="M95 95H165M112 118H148M95 141H165M112 164H148M95 187H165M112 210H148M95 233H165"/>
  </g>
  <g stroke="${C.amber}" stroke-width="5">
    <path d="M270 40V135M270 195V290"/>
    <path d="M230 135H310M230 195H310" stroke-width="7"/>
  </g>
  <g fill="${C.paper}"><circle cx="130" cy="40" r="7"/><circle cx="270" cy="40" r="7"/><circle cx="130" cy="290" r="7"/><circle cx="270" cy="290" r="7"/></g>
</svg>`;

const ogHtml = `<!doctype html><html><head><style>${fontFaces}
*{box-sizing:border-box}
body{margin:0;width:1200px;height:630px;background:${C.scope};color:${C.paper};font-family:Geist,sans-serif;
position:relative;overflow:hidden;
background-image:linear-gradient(rgba(111,211,224,.10) 1px,transparent 1px),linear-gradient(90deg,rgba(111,211,224,.10) 1px,transparent 1px);
background-size:48px 48px;background-position:-1px -1px}
.pane{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 80px}
.text{width:640px}
.bar{width:96px;height:6px;background:${C.amber};margin-bottom:36px}
h1{font-family:Fraunces,Georgia,serif;font-variation-settings:"SOFT" 50;font-weight:600;font-size:80px;line-height:1.02;letter-spacing:-0.02em;margin:0 0 24px}
.role{font-size:30px;line-height:1.3;color:${C.paper};margin:0 0 28px}
.areas{font-size:25px;line-height:1.4;color:${C.muted};margin:0;font-feature-settings:"tnum"}
.trace{position:absolute;left:0;right:0;bottom:0;height:8px;background:${C.signal}}
</style></head><body><div class="pane">
<div class="text"><div class="bar"></div><h1>${profile.name}</h1>
<p class="role">${role}</p>
<p class="areas">Hybrid energy storage protection, Digital Twins and embedded IoT</p></div>
${motif}</div><div class="trace"></div></body></html>`;

// Apple touch icon: the header brand mark (ring on a vertical wire) on the scope colour.
const iconHtml = `<!doctype html><html><body style="margin:0;width:180px;height:180px;background:${C.scope}">
<svg width="180" height="180" viewBox="0 0 22 22" fill="none" stroke-linecap="round">
<path d="M11 3.2v3.6M11 15.2v3.6" stroke="${C.signal}" stroke-width="1.1"/>
<circle cx="11" cy="11" r="4.2" stroke="${C.amber}" stroke-width="1.3"/></svg></body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(ogHtml);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "public/og.png" });
  console.log("wrote public/og.png");
  const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await icon.setContent(iconHtml);
  await icon.screenshot({ path: "public/apple-touch-icon.png" });
  console.log("wrote public/apple-touch-icon.png");
} finally {
  await browser.close();
}
