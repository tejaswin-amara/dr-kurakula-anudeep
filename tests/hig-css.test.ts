// Source-level guards for the Apple HIG review fixes (docs/APPLE_HIG_REVIEW.md) that a browser cannot
// emulate: Playwright has no switch for the reduced-transparency setting.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/styles/global.css"), "utf8");

describe("HIG review CSS guards", () => {
  it("makes the sticky header opaque and drops its blur for reduced transparency (materials.md)", () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-transparency: reduce\)\s*\{\s*\.site-header\s*\{\s*background: var\(--paper\);\s*backdrop-filter: none;/,
    );
  });

  it("caps the display type sizes by viewport width so enlarged text keeps a word on one line (typography.md)", () => {
    expect(css).toMatch(/--step-4: min\(\s*clamp\([^)]*\),\s*10vw\s*\)/);
    expect(css).toMatch(/--step-5: min\(clamp\([^)]*\), 10\.5vw\)/);
  });

  it("lets the grid tracks that hold text shrink below their content (layout.md)", () => {
    expect(css).toMatch(/\.ref-list\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
  });
});
