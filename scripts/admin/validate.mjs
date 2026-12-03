// Validation for the files in src/data, used by the local admin dashboard before anything is written.
// Spec language: "s" string, "n" number, "b" boolean, "any" anything, [spec] array of spec,
// { key: spec, "?key": spec } object where a leading "?" marks an optional key.

const profileCourse = { title: "s", provider: "s" };
const specs = {
  "profile.json": {
    name: "s",
    role: "s",
    institution: "s",
    location: "s",
    email: "s",
    orcid: "s",
    orcidUrl: "s",
    linkedinUrl: "s",
    headline: "s",
    biography: "s",
    researchInterests: ["s"],
    education: [{ degree: "s", institution: "s", period: "s", grade: "s", "?thesis": "s" }],
    teachingAssistantCourses: [{ course: "s", code: "s", terms: "s" }],
    technicalStack: [{ group: "s", items: ["s"] }],
    recognition: [{ kind: "s", title: "s", detail: "s", "?amount": "any", "?short": "any" }],
    courses: [profileCourse],
    facultyCourses: [{ course: "s", institution: "s", period: "s" }],
  },
  "experience.json": [
    {
      id: "s",
      role: "s",
      department: "s",
      institution: "s",
      location: "s",
      period: "s",
      category: "s",
      highlights: ["s"],
      "?featured": "any",
      "?href": "any",
      "?highlight": "any",
      "?project": "any",
      "?sponsor": "any",
      "?people": "any",
    },
  ],
  "patents.json": [
    {
      id: "s",
      title: "s",
      applicationNo: "s",
      "?grantNo": "s",
      status: "s",
      year: "n",
      summary: "s",
      "?grantYear": "n",
    },
  ],
  "publications.json": [
    {
      id: "s",
      title: "s",
      "?authors": "s",
      venue: "s",
      publisher: "s",
      year: "n",
      type: "s",
      status: "s",
      "?doi": "s",
      tags: ["s"],
      "?bibtex": "s",
      "?volume": "s",
      "?issue": "s",
      "?pages": "s",
      "?award": "any",
      "?listed": "b",
    },
  ],
  "results.json": {
    "?_source": "s",
    efficiencyProgression: [{ label: "s", platform: "s", value: "n", "?ideal": "b" }],
    batteryCurrentShare: { passive: "n", fuzzyRl: "n" },
    modeEfficiency: [{ mode: "s", baseline: "n", proposed: "n" }],
    charging: [{ component: "s", before: "n", after: "n" }],
    regression: [{ model: "s", split: "s", mse: "n", mae: "n", r2: "n" }],
  },
  "paper-facts.json": {
    "?_source": "s",
    pack: {
      battery: { chemistry: "s", volts: "n", ampHours: "n" },
      supercapacitor: { volts: "n", farads: "n" },
    },
    supervisoryLimitAmps: "n",
    platforms: { simulation: "s", hil: "s", embedded: "s" },
    dma: { minC: "n", maxC: "n" },
    twinSyncError: { min: "n", max: "n" },
    boards: ["s"],
    project: "s",
  },
};

export const fileNames = Object.keys(specs);

const kind = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);

function check(spec, value, path, errors) {
  if (spec === "any") return;
  if (spec === "s" || spec === "n" || spec === "b") {
    const want = { s: "string", n: "number", b: "boolean" }[spec];
    if (kind(value) !== want) errors.push(`${path}: expected ${want}, got ${kind(value)}`);
    else if (spec === "n" && !Number.isFinite(value)) errors.push(`${path}: not a finite number`);
    return;
  }
  if (Array.isArray(spec)) {
    if (!Array.isArray(value)) return errors.push(`${path}: expected a list, got ${kind(value)}`);
    value.forEach((item, i) => {
      check(spec[0], item, `${path}[${i}]`, errors);
    });
    return;
  }
  if (kind(value) !== "object")
    return errors.push(`${path}: expected an object, got ${kind(value)}`);
  const known = new Set();
  for (const [rawKey, sub] of Object.entries(spec)) {
    const optional = rawKey.startsWith("?");
    const key = optional ? rawKey.slice(1) : rawKey;
    known.add(key);
    if (!(key in value)) {
      if (!optional) errors.push(`${path}.${key}: required`);
      continue;
    }
    check(sub, value[key], `${path}.${key}`, errors);
  }
  for (const key of Object.keys(value))
    if (!known.has(key)) errors.push(`${path}.${key}: unknown field`);
}

function unique(list, key, path, errors) {
  const seen = new Set();
  list.forEach((item, i) => {
    if (typeof item?.[key] !== "string") return;
    if (item[key].trim() === "") errors.push(`${path}[${i}].${key}: must not be empty`);
    if (seen.has(item[key])) errors.push(`${path}[${i}].${key}: duplicate "${item[key]}"`);
    seen.add(item[key]);
  });
}

const isHttps = (u) => /^https:\/\/[^\s]+$/.test(u);

/** Returns a list of error strings. An empty list means the data may be saved. */
export function validate(file, data) {
  const spec = specs[file];
  if (!spec) return [`${file}: not an editable file`];
  const errors = [];
  check(spec, data, file.replace(/\.json$/, ""), errors);
  if (errors.length) return errors;

  if (file === "profile.json") {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email))
      errors.push("profile.email: not an email address");
    if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(data.orcid))
      errors.push("profile.orcid: expected 0000-0000-0000-000X");
    if (!isHttps(data.orcidUrl)) errors.push("profile.orcidUrl: must start with https://");
    if (!isHttps(data.linkedinUrl)) errors.push("profile.linkedinUrl: must start with https://");
    if (!data.name.startsWith("Dr.")) errors.push('profile.name: keep the "Dr." title');
  }
  if (file === "publications.json") {
    unique(data, "id", "publications", errors);
    data.forEach((p, i) => {
      if (p.title.trim() === "") errors.push(`publications[${i}].title: must not be empty`);
      if (p.doi !== undefined && p.doi !== "" && !/^10\.\d{4,9}\/\S+$/.test(p.doi))
        errors.push(`publications[${i}].doi: not a DOI`);
      if (p.year < 1990 || p.year > 2100) errors.push(`publications[${i}].year: out of range`);
    });
  }
  if (file === "patents.json") {
    unique(data, "id", "patents", errors);
    data.forEach((p, i) => {
      if (p.status === "granted" && !p.grantNo)
        errors.push(`patents[${i}].grantNo: required when granted`);
    });
    if (!data.some((p) => p.status === "granted"))
      errors.push("patents: at least one granted patent is required");
  }
  if (file === "experience.json") unique(data, "id", "experience", errors);
  return errors;
}
