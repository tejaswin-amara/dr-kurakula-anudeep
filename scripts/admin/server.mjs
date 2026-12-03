// Local admin dashboard for the site's data files (src/data/*.json).
// Run: npm run admin. It listens on 127.0.0.1 only, needs the one-time token printed at start-up,
// validates every save, keeps a backup of the previous file, and never touches git or the deploy.
import { execFile } from "node:child_process";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fileNames, validate } from "./validate.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const MAX_BODY = 2 * 1024 * 1024;
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};
const uiFiles = { "/": "index.html", "/app.js": "app.js", "/app.css": "app.css" };
const csp =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function sameToken(a, b) {
  const x = Buffer.from(String(a ?? ""));
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function readBody(req) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        fail(Object.assign(new Error("Request too large"), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => ok(Buffer.concat(chunks).toString("utf8")));
    req.on("error", fail);
  });
}

/** Writes pretty JSON, with a timestamped backup of the old file. Returns the backup path. */
function saveFile({ dataDir, backupDir }, file, data, format) {
  const target = join(dataDir, file);
  mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backup = join(backupDir, `${file}.${stamp}`);
  writeFileSync(backup, readFileSync(target));
  const tmp = `${target}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(tmp, target);
  if (format) {
    // Match the repo's Biome style so the git diff only shows real edits. Failure is harmless.
    const biome = resolve(here, "../../node_modules/.bin/biome");
    return new Promise((done) =>
      execFile(biome, ["format", "--write", target], () => done(backup)),
    );
  }
  return Promise.resolve(backup);
}

export function createAdminServer({
  dataDir = resolve(here, "../../src/data"),
  backupDir = resolve(here, "../../.admin-backups"),
  token = randomBytes(24).toString("hex"),
  format = true,
} = {}) {
  let port = 0;
  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": csp,
      "Referrer-Policy": "no-referrer",
      ...headers,
    });
    res.end(body);
  };
  const json = (res, status, obj) =>
    send(res, status, JSON.stringify(obj), { "Content-Type": "application/json; charset=utf-8" });

  const server = createServer(async (req, res) => {
    try {
      port = server.address().port;
      const host = req.headers.host;
      if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`)
        return json(res, 403, { error: "Bad host" });
      const url = new URL(req.url ?? "/", `http://${host}`);

      if (req.method === "GET" && uiFiles[url.pathname]) {
        const name = uiFiles[url.pathname];
        const ext = name.slice(name.lastIndexOf("."));
        return send(res, 200, readFileSync(join(here, "ui", name)), { "Content-Type": types[ext] });
      }
      if (!url.pathname.startsWith("/api/")) return json(res, 404, { error: "Not found" });

      if (!sameToken(req.headers["x-admin-token"], token))
        return json(res, 401, { error: "Missing or wrong token" });
      if (req.method !== "GET" && req.headers.origin !== `http://${host}`)
        return json(res, 403, { error: "Bad origin" });

      if (req.method === "GET" && url.pathname === "/api/files")
        return json(res, 200, { files: fileNames });

      const m = /^\/api\/data\/([\w.-]+)$/.exec(url.pathname);
      if (!m || !fileNames.includes(m[1])) return json(res, 404, { error: "Unknown file" });
      const file = m[1];

      if (req.method === "GET")
        return json(res, 200, { data: JSON.parse(readFileSync(join(dataDir, file), "utf8")) });

      if (req.method === "PUT") {
        let body;
        try {
          body = JSON.parse(await readBody(req));
        } catch (e) {
          if (e.status) return json(res, e.status, { error: e.message });
          return json(res, 400, { error: "Body is not valid JSON" });
        }
        const errors = validate(file, body?.data);
        if (errors.length) return json(res, 422, { errors });
        if (body.dryRun === true) return json(res, 200, { ok: true, dryRun: true });
        const backup = await saveFile({ dataDir, backupDir }, file, body.data, format);
        return json(res, 200, { ok: true, backup });
      }
      return json(res, 405, { error: "Method not allowed" });
    } catch (e) {
      console.error(e);
      return json(res, 500, { error: "Server error" });
    }
  });
  return { server, token };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { server, token } = createAdminServer();
  server.listen(Number(process.env.ADMIN_PORT ?? 4322), "127.0.0.1", () => {
    const { port } = server.address();
    console.log(`Admin dashboard: http://127.0.0.1:${port}/#token=${token}`);
    console.log(
      "Local only. Edits write to src/data/*.json; review with git diff, then commit and open a pull request.",
    );
  });
}
