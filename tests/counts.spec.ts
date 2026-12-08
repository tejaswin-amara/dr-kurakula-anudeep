// The built site shows the true paper counts and never names a hidden (listed: false) paper.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

type Paper = { id: string; title: string; status: string; listed?: boolean };
const publications: Paper[] = JSON.parse(
  readFileSync(join(process.cwd(), "src/data/publications.json"), "utf8"),
);

const published = publications.filter((p) => p.status === "published" && p.listed !== false);
const accepted = publications.filter((p) => p.status === "accepted");
const underReview = publications.filter((p) => p.status === "under-review");
const hidden = publications.filter((p) => p.listed === false);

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
  await expect(total).toContainText("9 conference (Scopus indexed, 3 published, 6 accepted)");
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
  expect(accepted.length).toBeLessThanOrEqual(6); // entered accepted papers never exceed the declared 6
  expect(underReview.length).toBe(1);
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

test.describe("hidden papers never leak", () => {
  for (const path of routes) {
    test(`${path} does not name a hidden paper`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.ok(), path).toBe(true);
      const body = await res.text();
      for (const p of hidden) {
        expect(body, `${p.id} title`).not.toContain(p.title);
        expect(body, `${p.id} id`).not.toContain(p.id);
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
