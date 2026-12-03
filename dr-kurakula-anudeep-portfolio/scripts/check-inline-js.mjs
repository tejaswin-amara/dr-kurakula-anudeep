// Fails when any built HTML page carries more than 15 KB of inline JavaScript.
// Usage: node scripts/check-inline-js.mjs [distDir]   (default: dist)
// Only inline <script> blocks without a src attribute count. JSON-LD and other
// non-JavaScript script types are ignored.
import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { argv, exit } from "node:process";

const LIMIT_BYTES = 15 * 1024;
const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const JS_TYPE_RE = /^(|text\/javascript|application\/javascript|module)$/i;

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith(".html")) out.push(path);
  }
  return out;
}

function inlineJsBytes(html) {
  let total = 0;
  for (const [, attrs, body] of html.matchAll(SCRIPT_RE)) {
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]*)/i)?.[1] ?? "").trim();
    if (!JS_TYPE_RE.test(type)) continue;
    total += Buffer.byteLength(body, "utf8");
  }
  return total;
}

const distDir = resolve(argv[2] ?? "dist");
let files;
try {
  files = await htmlFiles(distDir);
} catch (error) {
  console.error(`check-inline-js: cannot read ${distDir}: ${error.message}`);
  exit(1);
}
if (files.length === 0) {
  console.error(`check-inline-js: no HTML files found in ${distDir}`);
  exit(1);
}

let failures = 0;
for (const file of files.sort()) {
  const bytes = inlineJsBytes(await readFile(file, "utf8"));
  const name = relative(distDir, file);
  const over = bytes > LIMIT_BYTES;
  if (over) failures += 1;
  console.log(
    `${over ? "FAIL" : "ok  "} ${name}: ${(bytes / 1024).toFixed(2)} KB inline JS (limit 15 KB)`,
  );
}

if (failures > 0) {
  console.error(`check-inline-js: ${failures} page(s) exceed the 15 KB inline JS budget`);
  exit(1);
}
console.log(`check-inline-js: ${files.length} page(s) within budget`);
