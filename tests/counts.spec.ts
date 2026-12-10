// The built site shows the true paper counts and never names a hidden (listed: false) paper.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

type Paper = { id: string; title: string; status: string; listed?: boolean };
const publications: Paper[] = JSON.parse(
  readFileSync(join(process.cwd(), "src/data/publications.json"), "utf8"),
);

const { withheld, withheldTokens } = JSON.parse(
  readFileSync(join(process.cwd(), "tests/fixtures/withheld-title-hashes.json"), "utf8"),
) as { withheld: { words: number; sha256: string }[]; withheldTokens: string[] };

const published = publications.filter((p) => p.status === "published" && p.listed !== false);
const accepted = publications.filter((p) => p.status === "accepted");
const underReview = publications.filter((p) => p.status === "under-review");

const routes = [
  "/",
  "/research",
  "/research/hess-protection",
  "/research/component-digital-twin",
  "/research/embedded-iot",
  "/publications",
  "/teaching",
  "/about",
  "/cv",
  "/contact",
  "/accessibility",
  "/llms.txt",
  "/sitemap.xml",
];

test("home stats show the author's paper counts", async ({ page }) => {
  await page.goto("/");
  const tile = (label: string) =>
    page.locator(".stat", { has: page.getByText(label, { exact: true }) });
  await expect(tile("Papers in total")).toContainText("15");
  const total = tile("Papers in total");
  await expect(total).toContainText("5 journal (3 SCI, 2 UGC\u00a0CARE)");
  await expect(total).toContainText(
    "9 conference (3 published, 6 accepted, as declared by the author)",
  );
  await expect(total).toContainText("1 under review");
  // journals and conferences are not separate tiles: the one tile carries them
  await expect(
    page.locator(".stat", { has: page.getByText("Journal papers", { exact: true }) }),
  ).toHaveCount(0);
  await expect(
    page.locator(".stat", { has: page.getByText("Conference papers", { exact: true }) }),
  ).toHaveCount(0);
  await expect(tile("Indian patents")).toContainText("2");
  expect(published.length).toBe(8); // listed, published entries: 5 journals + 3 conference papers
  expect(accepted.length).toBe(0); // the accepted papers are the author's count; none is entered (docs/CONSENT_REMOVAL.md)
  expect(underReview.length).toBe(1);
});

test("/publications ties its list of 9 to the home total of 15", async ({ page }) => {
  await page.goto("/publications");
  await expect(page.locator("#papers-heading")).toContainText("(9)");
  const note = page.locator("#pub-reconcile");
  await expect(note).toContainText("5 journal papers, 3 conference papers and 1 under review (9)");
  await expect(note).toContainText("total of 15 also counts 6 accepted conference papers");
  await page.goto("/");
  await expect(page.locator(".stat", { hasText: "Papers in total" })).toContainText("15");
  // no page states an unlabelled student or group paper count
  for (const r of ["/teaching", "/research/embedded-iot", "/about", "/cv"]) {
    await page.goto(r);
    const text = (await page.locator("body").innerText()).toLowerCase();
    expect(text, r).not.toMatch(/(?:four|\d+) (?:conference )?papers (?:by|from)|student papers/);
  }
});

test("home credential line names the JRF post and DRDO-CARS, not a Research Associate", async ({
  page,
}) => {
  await page.goto("/");
  const line = page.locator(".hero-former");
  await expect(line).toContainText("Junior Research Fellow");
  await expect(line).toContainText("DRDO‑CARS");
  await expect(line).not.toContainText(/Research Associate|DRDO CAS/);
});

test.describe("withheld papers never leak", () => {
  for (const path of routes) {
    test(`${path} does not name a withheld paper`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.ok(), path).toBe(true);
      const words = (await res.text())
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
      for (const { words: n, sha256 } of withheld) {
        for (let i = 0; i + n <= words.length; i++) {
          const digest = createHash("sha256")
            .update(words.slice(i, i + n).join(" "))
            .digest("hex");
          expect(digest, `${path}: a withheld title`).not.toBe(sha256);
        }
      }
      const tokens = new Set(withheldTokens);
      for (const w of new Set(words)) {
        if (w.length >= 7)
          expect(
            tokens.has(createHash("sha256").update(w).digest("hex")),
            `${path}: a withheld title word`,
          ).toBe(false);
      }
    });
  }
});

test("the paper counts live on the home page only, not on the research page", async ({ page }) => {
  await page.goto("/research");
  await expect(page.locator(".stat")).toHaveCount(0);
  const heads = await page.locator("main h2").allTextContents();
  expect(heads).not.toContain("Research output");
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Papers, patents and funding" })).toContainText(
    "15",
  );
});
