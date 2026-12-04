// Post-build: collects the sha256 hashes Astro puts in each page's meta CSP and writes them into
// dist/_headers, so the header CSP is as strict as the meta tag (no 'unsafe-inline').
// Usage: node scripts/csp-headers.mjs [distDir]   (or CV_DIST / DIST env var). Run after export-cv-pdf.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseHTML } from "linkedom";

const dist = resolve(process.argv[2] ?? process.env.DIST ?? process.env.CV_DIST ?? "dist");

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith(".html")) yield full;
  }
}

const hashes = { "script-src": new Set(), "style-src": new Set() };
for (const file of htmlFiles(dist)) {
  const { document } = parseHTML(readFileSync(file, "utf8"));
  for (const tag of document.querySelectorAll("meta")) {
    if (tag.getAttribute("http-equiv")?.toLowerCase() !== "content-security-policy") continue;
    for (const directive of (tag.getAttribute("content") ?? "").split(";")) {
      const [name, ...values] = directive.trim().split(/\s+/);
      if (name in hashes)
        for (const v of values) if (/^'sha(256|384|512)-/.test(v)) hashes[name].add(v);
    }
  }
}

const headersPath = join(dist, "_headers");
const lines = readFileSync(headersPath, "utf8").split("\n");
const out = lines.map((line) => {
  if (!/^\s*Content-Security-Policy:/.test(line)) return line;
  return line
    .replace(/'unsafe-inline'\s*/g, "")
    .replace(/(script-src|style-src)([^;]*)/g, (_m, name, rest) => {
      const base = rest.replace(/'sha\d+-[^']*'\s*/g, "").trim();
      return [name, base, ...hashes[name]].filter(Boolean).join(" ");
    });
});
writeFileSync(headersPath, out.join("\n"));
console.log(
  `CSP headers: ${hashes["script-src"].size} script and ${hashes["style-src"].size} style hashes written to ${headersPath}`,
);
