// Store on the local disk, used by `npm run admin`. Keeps a timestamped backup of every file it changes.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fail } from "./core.mjs";

const sha = (buf) => createHash("sha1").update(buf).digest("hex");

export function createFsStore(root, backupDir) {
  const abs = (p) => join(root, p);
  const backup = (p) => {
    if (!existsSync(abs(p))) return;
    mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    writeFileSync(join(backupDir, `${p.replaceAll("/", "__")}.${stamp}`), readFileSync(abs(p)));
  };
  const walk = (dir) =>
    existsSync(abs(dir))
      ? readdirSync(abs(dir), { withFileTypes: true }).flatMap((e) => {
          const rel = `${dir}/${e.name}`;
          return e.isDirectory() ? walk(rel) : [{ path: rel }];
        })
      : [];

  return {
    list: async () => [...walk("src"), ...walk("public"), { path: "public/robots.txt" }],
    read: async (p) => {
      if (!existsSync(abs(p))) throw fail(404, "File not found");
      const buf = readFileSync(abs(p));
      return { text: buf.toString("utf8"), version: sha(buf) };
    },
    write: async (p, content, { version, base64, create } = {}) => {
      const exists = existsSync(abs(p));
      if (create && exists) throw fail(409, "A file with that name already exists");
      if (!create && !exists) throw fail(404, "File not found");
      if (!create && version && sha(readFileSync(abs(p))) !== version)
        throw fail(409, "This file changed on disk since you opened it. Reload and try again.");
      backup(p);
      mkdirSync(dirname(abs(p)), { recursive: true });
      const buf = base64 ? Buffer.from(content, "base64") : Buffer.from(content, "utf8");
      writeFileSync(abs(p), buf);
      return { message: "Saved to disk. Review with git diff, then commit.", version: sha(buf) };
    },
    remove: async (p, { version } = {}) => {
      if (!existsSync(abs(p))) throw fail(404, "File not found");
      if (version && sha(readFileSync(abs(p))) !== version)
        throw fail(409, "This file changed since you opened it.");
      backup(p);
      rmSync(abs(p));
      return { message: "Deleted from disk. Review with git status." };
    },
  };
}
