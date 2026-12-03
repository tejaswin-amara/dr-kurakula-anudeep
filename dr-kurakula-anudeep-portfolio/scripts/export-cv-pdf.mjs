// Renders dist/cv/index.html to dist/cv/Kurakula_Anudeep_CV.pdf after `astro build`.
// Serves dist/ from a throwaway local server so the page loads its CSS and fonts.
// Usage: node scripts/export-cv-pdf.mjs [distDir]. Output is a tagged PDF with an outline.
// Needs Playwright's Chromium (`npx playwright install chromium`).
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { chromium } from "@playwright/test";

// Build output to read from: first argument, then CV_DIST, then ./dist.
const dist = resolve(process.argv[2] ?? process.env.CV_DIST ?? "dist");
const outFile = join(dist, "cv", "Kurakula_Anudeep_CV.pdf");
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = normalize(join(dist, urlPath));
  if (file !== dist && !file.startsWith(dist + sep)) return res.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { port } = server.address();

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: "print", colorScheme: "light" });
  await page.goto(`http://127.0.0.1:${port}/cv/`, { waitUntil: "networkidle" });
  await page.pdf({
    path: outFile,
    format: "A4",
    printBackground: false,
    tagged: true,
    outline: true,
    margin: { top: "16mm", right: "16mm", bottom: "16mm", left: "16mm" },
  });
  console.log(`CV PDF written to ${outFile}`);
} finally {
  await browser.close();
  server.close();
}
