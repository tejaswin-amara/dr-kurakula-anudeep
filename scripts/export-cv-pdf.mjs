import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const targetUrl = process.env.CV_URL ?? "http://127.0.0.1:4321/cv";
const outDir = join(process.cwd(), "public", "cv");
const outFile = join(outDir, "Dr_Kurakula_Anudeep_CV_Public.pdf");

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.pdf({
    path: outFile,
    format: "A4",
    printBackground: false,
    margin: { top: "16mm", right: "16mm", bottom: "16mm", left: "16mm" },
  });
  console.log(`Exported sanitized CV PDF to ${outFile}`);
} finally {
  await browser.close();
}
