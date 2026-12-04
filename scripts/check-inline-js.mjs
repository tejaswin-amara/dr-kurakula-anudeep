// Fails when any built HTML page carries more than 15 KB of inline JavaScript.
// Usage: node scripts/check-inline-js.mjs [distDir]   (default: dist)
// What counts is decided in inline-js-bytes.mjs: inline <script> elements that run as JavaScript.
import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { argv, exit } from "node:process";
import { inlineJsBytes } from "./inline-js-bytes.mjs";

const LIMIT_BYTES = 15 * 1024;
async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith(".html")) out.push(path);
  }
  return out;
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
