// Admin dashboard UI. Builds a form from whatever JSON the server returns. All values go through
// textContent or .value, never innerHTML.
const token = new URLSearchParams(location.hash.slice(1)).get("token") ?? "";
history.replaceState(null, "", location.pathname);

const $ = (id) => document.getElementById(id);
const statusEl = $("status");
const errorsEl = $("errors");
const editor = $("editor");
const saveBtn = $("save");
let file = null; // { path, kind }
let data = null; // parsed JSON for data files
let text = ""; // text for page files
let version = null;
let saved = "";
let mode = "form";
let hosted = false;
let badJson = false; // raw view holds text that does not parse; Save must stay off

const say = (text) => {
  statusEl.textContent = text;
};
const showErrors = (list) => {
  errorsEl.replaceChildren(
    ...list.map((e) => {
      const li = document.createElement("li");
      li.textContent = e;
      return li;
    }),
  );
};
const current = () => (file?.kind === "source" ? text : JSON.stringify(data));
const dirty = () => file !== null && file.kind !== "image" && current() !== saved;
const refresh = () => {
  saveBtn.disabled = badJson || !dirty();
  say(
    badJson
      ? "The JSON is not valid, so Save is off."
      : dirty()
        ? "Unsaved changes."
        : "No changes.",
  );
};

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { ...(token ? { "x-admin-token": token } : {}), "content-type": "application/json" },
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

const el = (tag, props = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.includes("-")) node.setAttribute(k, v);
    else node[k] = v;
  }
  node.append(...kids);
  return node;
};
const kindOf = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
const blank = (v) => {
  switch (kindOf(v)) {
    case "string":
      return "";
    case "number":
      return 0;
    case "boolean":
      return false;
    case "array":
      return [];
    case "object":
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]));
    default:
      return null;
  }
};
const LONG = new Set(["biography", "bibtex", "summary", "headline", "detail", "_source", "thesis"]);
const TITLE_KEYS = [
  "title",
  "name",
  "role",
  "course",
  "label",
  "model",
  "mode",
  "component",
  "group",
  "degree",
  "kind",
  "id",
];
const itemTitle = (item, i) => {
  if (item && typeof item === "object") {
    for (const k of TITLE_KEYS) if (typeof item[k] === "string" && item[k]) return item[k];
  }
  return `Item ${i + 1}`;
};
const label = (key) =>
  String(key)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^_/, "")
    .toLowerCase();

function field(key, control, id) {
  return el(
    "div",
    { className: "field" },
    el("label", { htmlFor: id, textContent: label(key) }),
    control,
  );
}
let uid = 0;

function renderValue(parent, key, name) {
  const value = parent[key];
  const id = `f${uid++}`;
  const kind = kindOf(value);
  const touch = () => {
    refresh();
  };
  if (kind === "string") {
    const long = LONG.has(name) || value.length > 90 || value.includes("\n");
    const input = long ? el("textarea", { id, value }) : el("input", { id, type: "text", value });
    input.addEventListener("input", () => {
      parent[key] = input.value;
      touch();
    });
    return field(name, input, id);
  }
  if (kind === "number") {
    const input = el("input", { id, type: "number", value: String(value) });
    input.step = "any";
    input.addEventListener("input", () => {
      parent[key] = input.value === "" ? Number.NaN : Number(input.value);
      touch();
    });
    return field(name, input, id);
  }
  if (kind === "boolean") {
    const input = el("input", { id, type: "checkbox", checked: value });
    input.addEventListener("change", () => {
      parent[key] = input.checked;
      touch();
    });
    return field(name, input, id);
  }
  if (kind === "array") return renderArray(parent, key, name, id);
  if (kind === "object") return renderObject(value, name);
  return field(name, el("span", { textContent: "empty" }), id);
}

function renderObject(obj, name, extraKeys = []) {
  const box = el("fieldset", {}, el("legend", { textContent: label(name) }));
  for (const k of Object.keys(obj)) box.append(renderValue(obj, k, k));
  const missing = extraKeys.filter((k) => !(k in obj));
  if (missing.length) {
    const sel = el(
      "select",
      { "aria-label": "Add a field" },
      el("option", { value: "", textContent: "Add a field..." }),
    );
    for (const [k] of missing) sel.append(el("option", { value: k, textContent: k }));
    sel.addEventListener("change", () => {
      const found = missing.find(([k]) => k === sel.value);
      if (!found) return;
      obj[found[0]] = blank(found[1]);
      draw();
      refresh();
    });
    box.append(el("div", { className: "row" }, sel));
  }
  return box;
}

function renderArray(parent, key, name, id) {
  const list = parent[key];
  // Lists of strings (and empty lists) become one textarea, one entry per line.
  if (list.every((x) => typeof x === "string")) {
    const input = el("textarea", { id, value: list.join("\n") });
    input.rows = Math.min(10, Math.max(2, list.length + 1));
    input.addEventListener("input", () => {
      parent[key] = input.value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      refresh();
    });
    return field(`${name} (one per line)`, input, id);
  }
  const union = new Map();
  for (const item of list)
    if (kindOf(item) === "object")
      for (const [k, v] of Object.entries(item)) if (!union.has(k)) union.set(k, v);
  const box = el("fieldset", {}, el("legend", { textContent: `${label(name)} (${list.length})` }));
  list.forEach((item, i) => {
    const d = el("details", { className: "item" });
    const move = (by) => {
      const j = i + by;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      draw();
      refresh();
    };
    const btn = (text, fn, cls = "") => {
      const b = el("button", { type: "button", className: `small ${cls}`, textContent: text });
      b.addEventListener("click", (e) => {
        e.preventDefault();
        fn();
      });
      return b;
    };
    d.append(el("summary", {}, el("span", { className: "t", textContent: itemTitle(item, i) })));
    const body = el("div", { className: "body" });
    body.append(
      el(
        "div",
        { className: "row" },
        btn("Move up", () => move(-1)),
        btn("Move down", () => move(1)),
        btn(
          "Delete",
          () => {
            if (!confirm(`Delete "${itemTitle(item, i)}"?`)) return;
            list.splice(i, 1);
            draw();
            refresh();
          },
          "danger",
        ),
      ),
    );
    if (kindOf(item) === "object") {
      for (const k of Object.keys(item)) body.append(renderValue(item, k, k));
      const missing = [...union].filter(([k]) => !(k in item));
      if (missing.length) {
        const sel = el(
          "select",
          { "aria-label": "Add a field" },
          el("option", { value: "", textContent: "Add a field..." }),
        );
        for (const [k] of missing) sel.append(el("option", { value: k, textContent: k }));
        sel.addEventListener("change", () => {
          const found = missing.find(([k]) => k === sel.value);
          if (!found) return;
          item[found[0]] = blank(found[1]);
          draw();
          refresh();
        });
        body.append(el("div", { className: "row" }, sel));
      }
    } else body.append(renderValue(list, i, `value ${i + 1}`));
    d.append(body);
    box.append(d);
  });
  const add = el("button", { type: "button", textContent: "Add item" });
  add.addEventListener("click", () => {
    const template = list.find((x) => kindOf(x) === "object");
    list.push(template ? blank(template) : "");
    draw();
    refresh();
  });
  box.append(el("div", { className: "row" }, add));
  return box;
}

const sendJson = (method, path, body) => api(path, { method, body: JSON.stringify(body) });
const fileUrl = (path) => `/api/admin/file?path=${encodeURIComponent(path)}`;
const nameOf = (path) => path.replace(/^src\/data\//, "").replace(/^src\//, "");

function draw() {
  badJson = false;
  const open = [...editor.querySelectorAll("details.item")].map((d) => d.open);
  editor.replaceChildren();
  const isData = file?.kind === "data";
  $("mode-form").hidden = $("mode-raw").hidden = !isData;
  $("save").hidden = file?.kind === "image";
  $("delete").hidden = isData || !file;
  if (!file) return;
  if (file.kind === "image") {
    const img = el("img", { src: `/${file.path.slice("public/".length)}`, alt: "" });
    img.className = "preview";
    editor.append(
      el("p", {
        textContent: `${file.path}. Use it in a page as /${file.path.slice("public/".length)}.`,
      }),
      img,
    );
    return;
  }
  if (file.kind === "source" || mode === "raw") {
    const source = file.kind === "source";
    const ta = el("textarea", {
      className: "raw",
      value: source ? text : JSON.stringify(data, null, 2),
    });
    ta.setAttribute("aria-label", source ? `Source of ${file.path}` : "Raw JSON");
    ta.spellcheck = false;
    ta.addEventListener("input", () => {
      if (source) {
        text = ta.value;
        return refresh();
      }
      try {
        data = JSON.parse(ta.value);
        badJson = false;
        showErrors([]);
        refresh();
      } catch (e) {
        badJson = true;
        showErrors([`Not valid JSON yet: ${e.message}`]);
        refresh();
      }
    });
    editor.append(ta);
    return;
  }
  uid = 0;
  const title = nameOf(file.path).replace(/\.json$/, "");
  if (Array.isArray(data)) editor.append(renderArray({ data }, "data", title, "root"));
  else editor.append(renderObject(data, title));
  [...editor.querySelectorAll("details.item")].forEach((d, i) => {
    d.open = open[i] ?? false;
  });
}

async function load(path, kind) {
  if (dirty() && !confirm("Discard unsaved changes?")) {
    $("file").value = file.path;
    return;
  }
  file = { path, kind };
  data = null;
  text = "";
  version = versions[path] ?? null; // images are not loaded, so this is the version a delete needs
  if (kind !== "image") {
    const r = await api(fileUrl(path));
    if (!r.ok) return say(`Could not load ${path}: ${r.body.error ?? r.status}`);
    version = r.body.version;
    if (kind === "source") text = r.body.text;
    else data = r.body.data;
  }
  saved = kind === "image" ? "" : current();
  showErrors([]);
  $("file").value = path;
  draw();
  refresh();
  if (kind === "image") say("Image.");
}

async function loadTree(selectPath) {
  hosted = !token; // the local dashboard always has a token in its link
  $("logout").hidden = !hosted;
  const r = await api("/api/admin/tree");
  if (!r.ok) {
    if (r.status === 401)
      say(
        hosted
          ? "Your session ended. Reload the page to sign in again."
          : "Not authorised. Open the full link printed by `npm run admin`.",
      );
    else say(`Could not load the file list: ${r.body.error ?? r.status}`);
    return false;
  }
  const groups = { data: "Data (forms)", source: "Pages, layouts and styles", image: "Images" };
  const sel = $("file");
  sel.replaceChildren();
  for (const [kind, name] of Object.entries(groups)) {
    const og = el("optgroup", { label: name });
    for (const f of r.body.files.filter((x) => x.kind === kind))
      og.append(el("option", { value: f.path, textContent: f.path.replace(/^src\/data\//, "") }));
    if (og.children.length) sel.append(og);
  }
  $("new-file").hidden = r.body.mode === "hosted"; // new pages are code: local dashboard only
  kinds = Object.fromEntries(r.body.files.map((f) => [f.path, f.kind]));
  versions = Object.fromEntries(r.body.files.map((f) => [f.path, f.version]));
  const first =
    selectPath ?? (r.body.files.find((f) => f.kind === "data") ?? r.body.files[0])?.path;
  if (first && kinds[first]) await load(first, kinds[first]);
  return true;
}
let kinds = {};
let versions = {};

$("file").addEventListener("change", (e) => load(e.target.value, kinds[e.target.value]));

saveBtn.addEventListener("click", async () => {
  saveBtn.disabled = true;
  say("Saving...");
  const body =
    file.kind === "source"
      ? { path: file.path, text, version }
      : { path: file.path, data, version };
  const r = await sendJson("PUT", "/api/admin/file", body);
  if (r.ok) {
    saved = current();
    version = r.body.version ?? version;
    showErrors([]);
    refresh();
    say(r.body.message ?? "Saved.");
  } else {
    showErrors(r.body.errors ?? [r.body.error ?? `Error ${r.status}`]);
    say("Not saved. Fix the problems listed above.");
    saveBtn.disabled = false;
  }
});

$("new-file").addEventListener("click", async () => {
  const path = prompt("Path of the new file, for example src/pages/news.astro");
  if (!path) return;
  const r = await sendJson("POST", "/api/admin/file", { path: path.trim(), text: "" });
  if (!r.ok) return showErrors(r.body.errors ?? [r.body.error ?? `Error ${r.status}`]);
  say(r.body.message ?? "Created.");
  await loadTree(path.trim());
});

$("delete").addEventListener("click", async () => {
  if (!file || !confirm(`Delete ${file.path}? This cannot be undone from here.`)) return;
  const r = await api(`${fileUrl(file.path)}&version=${encodeURIComponent(version ?? "")}`, {
    method: "DELETE",
  });
  if (!r.ok) return showErrors(r.body.errors ?? [r.body.error ?? `Error ${r.status}`]);
  file = null;
  saved = "";
  say(r.body.message ?? "Deleted.");
  await loadTree();
});

$("upload-btn").addEventListener("click", () => $("upload").click());
$("upload").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  const ext = f.name.split(".").pop().toLowerCase().replace("jpeg", "jpg");
  const base = f.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
  const path = prompt("Save as", `public/img/${base || "image"}.${ext}`);
  if (!path) return;
  const bytes = new Uint8Array(await f.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const r = await sendJson("POST", "/api/admin/upload", { path: path.trim(), base64: btoa(bin) });
  if (!r.ok) return showErrors(r.body.errors ?? [r.body.error ?? `Error ${r.status}`]);
  showErrors([]);
  say(r.body.message ?? "Uploaded.");
  await loadTree(path.trim());
});

$("logout").addEventListener("click", async () => {
  await sendJson("POST", "/api/admin/logout", {});
  location.reload();
});

for (const m of ["form", "raw"])
  $(`mode-${m}`).addEventListener("click", () => {
    mode = m;
    $("mode-form").setAttribute("aria-pressed", String(m === "form"));
    $("mode-raw").setAttribute("aria-pressed", String(m === "raw"));
    if (file) {
      draw();
      showErrors([]);
      refresh();
    }
  });

window.addEventListener("beforeunload", (e) => {
  if (dirty()) e.preventDefault();
});

loadTree();
