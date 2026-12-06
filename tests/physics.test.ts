// ADR 0012: spring physics from motion-dom only, in one lazy chunk. This pins the shape so a change to
// the dependency set, the import or the loader is a deliberate one.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const read = (p: string) => readFileSync(p, "utf8");

describe("ADR 0012 and the dependency", () => {
  it("is written and amends ADR 0008", () => {
    const adr = read("docs/adr/0012-spring-physics.md");
    expect(adr).toMatch(/Status:\*\* Accepted/);
    expect(adr).toMatch(/ADR 0008/);
    expect(adr).toMatch(/motion-dom/);
    expect(adr).toMatch(/GSAP/);
  });

  it("pins motion-dom to an exact version and adds no other animation engine", () => {
    expect(pkg.dependencies["motion-dom"]).toMatch(/^\d+\.\d+\.\d+$/);
    const all = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    for (const banned of [
      "gsap",
      "animejs",
      "framer-motion",
      "motion",
      "react",
      "react-dom",
      "@tsparticles/engine",
      "@tsparticles/confetti",
    ])
      expect(all).not.toContain(banned);
  });

  it("is imported only by physics.ts, which takes only the spring generator", () => {
    expect(existsSync("src/lib/physics.ts")).toBe(true);
    expect(read("src/lib/physics.ts")).toMatch(/import \{ spring \} from "motion-dom";/);
    for (const f of ["motion", "inview", "scan", "theme", "smooth-scroll"])
      expect(read(`src/lib/${f}.ts`)).not.toMatch(/motion-dom/);
  });

  it("is loaded only by a dynamic import behind canMove(), never at the top of motion.ts", () => {
    const m = read("src/lib/motion.ts");
    expect(m).not.toMatch(/^import .*physics/m);
    expect(m).toMatch(/import\("\.\/physics"\)/);
    const init = m.slice(m.indexOf("export function initMotion"), m.indexOf("// Card spotlight"));
    expect(init.indexOf("if (!canMove())")).toBeGreaterThan(-1);
    expect(init.indexOf("loadPhysics()")).toBeGreaterThan(init.indexOf("if (!canMove())"));
  });

  it("is not in the inline script and the old CSS spark burst is gone", () => {
    expect(read("src/layouts/BaseLayout.astro")).not.toMatch(/physics|motion-dom/);
    expect(read("src/styles/global.css")).not.toMatch(/stamp-spark/);
  });

  it("writes no inline style as a string (CSP): CSSOM and WAAPI only", () => {
    const p = read("src/lib/physics.ts");
    expect(p).not.toMatch(/setAttribute\(\s*["']style|cssText|innerHTML|insertAdjacentHTML/);
  });
});
