// Admin dashboard UI. Builds a form from whatever JSON the server returns. All values go through
// textContent or .value, never innerHTML.
const token = new URLSearchParams(location.hash.slice(1)).get("token") ?? "";
history.replaceState(null, "", location.pathname);

const $ = (id) => document.getElementById(id);
const statusEl = $("status");
const errorsEl = $("errors");
const editor = $("editor");
const saveBtn = $("save");
let file = null;
let data = null;
let saved = "";
let mode = "form";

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
const dirty = () => JSON.stringify(data) !== saved;
const refresh = () => {
  saveBtn.disabled = !dirty();
  say(dirty() ? "Unsaved changes." : "No changes.");
};

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { "x-admin-token": token, "content-type": "application/json" },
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

function draw() {
  const open = [...editor.querySelectorAll("details.item")].map((d) => d.open);
  editor.replaceChildren();
  if (mode === "raw") {
    const ta = el("textarea", { className: "raw", value: JSON.stringify(data, null, 2) });
    ta.setAttribute("aria-label", "Raw JSON");
    ta.spellcheck = false;
    ta.addEventListener("input", () => {
      try {
        data = JSON.parse(ta.value);
        showErrors([]);
        refresh();
      } catch (e) {
        showErrors([`Not valid JSON yet: ${e.message}`]);
      }
    });
    editor.append(ta);
    return;
  }
  uid = 0;
  if (Array.isArray(data))
    editor.append(renderArray({ data }, "data", file.replace(/\.json$/, ""), "root"));
  else editor.append(renderObject(data, file.replace(/\.json$/, "")));
  [...editor.querySelectorAll("details.item")].forEach((d, i) => {
    d.open = open[i] ?? false;
  });
}

async function load(name) {
  if (file && dirty() && !confirm("Discard unsaved changes?")) return;
  const r = await api(`/api/data/${name}`);
  if (!r.ok) return say(`Could not load ${name}: ${r.body.error ?? r.status}`);
  file = name;
  data = r.body.data;
  saved = JSON.stringify(data);
  showErrors([]);
  for (const b of $("files").children)
    b.setAttribute("aria-current", String(b.dataset.name === name));
  draw();
  refresh();
}

saveBtn.addEventListener("click", async () => {
  saveBtn.disabled = true;
  say("Saving...");
  const r = await api(`/api/data/${file}`, { method: "PUT", body: JSON.stringify({ data }) });
  if (r.ok) {
    saved = JSON.stringify(data);
    showErrors([]);
    refresh();
    say(
      `Saved ${file}. Previous version kept in ${r.body.backup ? "the .admin-backups folder" : "backups"}. Review with git diff, then commit.`,
    );
  } else {
    showErrors(r.body.errors ?? [r.body.error ?? `Error ${r.status}`]);
    say("Not saved. Fix the problems listed above.");
    saveBtn.disabled = false;
  }
});

for (const m of ["form", "raw"])
  $(`mode-${m}`).addEventListener("click", () => {
    mode = m;
    $("mode-form").setAttribute("aria-pressed", String(m === "form"));
    $("mode-raw").setAttribute("aria-pressed", String(m === "raw"));
    if (data) draw();
  });

window.addEventListener("beforeunload", (e) => {
  if (data && dirty()) e.preventDefault();
});

(async () => {
  const r = await api("/api/files");
  if (!r.ok) return say("Not authorised. Open the full link printed by `npm run admin`.");
  for (const name of r.body.files) {
    const b = el("button", { type: "button", textContent: name.replace(/\.json$/, "") });
    b.dataset.name = name;
    b.addEventListener("click", () => load(name));
    $("files").append(b);
  }
  load(r.body.files[0]);
})();
