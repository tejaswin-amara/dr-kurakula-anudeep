// The admin API, shared by the local server and the hosted Worker. It decides what is allowed
// (policy.mjs), validates and formats data files, and hands the result to a "store" (disk or GitHub).
//
// A store has: list() -> [{ path, version }], read(path) -> { text, version },
// write(path, content, { version, message, base64 }) -> { message, version },
// remove(path, { version, message }) -> { message }.
import { formatJson } from "./format.mjs";
import { classify, imageProblem, textProblem } from "./policy.mjs";
import { validate } from "./validate.mjs";

export const MAX_BODY = 2.5 * 1024 * 1024;
export const fail = (status, message) => Object.assign(new Error(message), { status });

const label = { data: "data", source: "page", image: "image" };

function treeFrom(files) {
  const out = new Map();
  for (const { path, version } of files) {
    const kind = classify(path);
    if (kind && !out.has(path)) out.set(path, { path, kind, version });
  }
  return [...out.values()].sort((a, b) => a.path.localeCompare(b.path));
}

/** Returns [status, jsonBody]. `route` is the part after /api/admin, e.g. "/file". */
export async function handleApi({ method, route, query, bodyText, store }) {
  try {
    if (method === "GET" && route === "/tree") {
      return [200, { files: treeFrom(await store.list()) }];
    }

    if (route === "/file" && method === "GET") {
      const path = query.get("path");
      const kind = classify(path);
      if (kind !== "data" && kind !== "source") return [404, { error: "Not an editable file" }];
      const { text, version } = await store.read(path);
      if (kind === "source") return [200, { kind, text, version }];
      return [200, { kind, data: JSON.parse(text), version }];
    }

    let body = {};
    if (method === "PUT" || method === "POST") {
      try {
        body = JSON.parse(bodyText || "{}");
      } catch {
        return [400, { error: "Body is not valid JSON" }];
      }
    }
    const path =
      route === "/file" && method === "DELETE"
        ? query.get("path")
        : (body.path ?? query.get("path"));
    const kind = classify(path);

    if (route === "/file" && method === "PUT") {
      if (kind === "data") {
        const errors = validate(path.slice("src/data/".length), body.data);
        if (errors.length) return [422, { errors }];
        if (body.dryRun === true) return [200, { ok: true, dryRun: true }];
        return [
          200,
          { ok: true, ...(await store.write(path, formatJson(body.data), opts(body, path))) },
        ];
      }
      if (kind === "source") {
        const problem = textProblem(body.text);
        if (problem) return [422, { errors: [problem] }];
        return [200, { ok: true, ...(await store.write(path, body.text, opts(body, path))) }];
      }
      return [404, { error: "Not an editable file" }];
    }

    if (route === "/file" && method === "POST") {
      if (kind !== "source")
        return [
          422,
          {
            errors: [
              "New files may only be pages, layouts, components, styles or notes under src/",
            ],
          },
        ];
      const problem = textProblem(body.text ?? "");
      if (problem) return [422, { errors: [problem] }];
      return [
        200,
        {
          ok: true,
          ...(await store.write(path, body.text ?? "", { ...opts(body, path), create: true })),
        },
      ];
    }

    if (route === "/upload" && method === "POST") {
      if (kind !== "image")
        return [422, { errors: ["Images go in public/img/ and must be .png, .jpg or .webp"] }];
      const problem = imageProblem(path, body.base64);
      if (problem) return [422, { errors: [problem] }];
      const message = `Upload ${path} via admin`;
      return [
        200,
        {
          ok: true,
          ...(await store.write(path, body.base64, {
            message,
            base64: true,
            create: !body.replace,
          })),
        },
      ];
    }

    if (route === "/file" && method === "DELETE") {
      if (kind !== "source" && kind !== "image")
        return [422, { errors: ["Data files cannot be deleted"] }];
      return [
        200,
        {
          ok: true,
          ...(await store.remove(path, {
            version: query.get("version"),
            message: `Delete ${path} via admin`,
          })),
        },
      ];
    }
    return [404, { error: "Not found" }];
  } catch (e) {
    if (e?.status) return [e.status, { error: e.message }];
    console.error(e);
    return [500, { error: "Server error" }];
  }
}

function opts(body, path) {
  return { version: body.version, message: `Edit ${path} via admin (${label[classify(path)]})` };
}
