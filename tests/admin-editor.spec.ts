// The local admin editor must never save text that is not valid JSON.
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";
import { createAdminServer } from "../scripts/admin/server.mjs";

const panel = createAdminServer();

test.beforeAll(async () => {
  await new Promise<void>((ok) => panel.server.listen(0, "127.0.0.1", ok));
});
test.afterAll(() => {
  panel.server.close();
});

test("raw JSON view turns Save off while the text is broken and back on once it parses", async ({
  page,
}) => {
  const port = (panel.server.address() as AddressInfo).port;
  await page.goto(`http://127.0.0.1:${port}/#token=${panel.token}`);
  await page.locator("#file").selectOption({ label: "patents.json" });
  await page.locator("#mode-raw").click();
  const box = page.locator("#editor textarea").first();
  const good = JSON.parse(await box.inputValue());
  good[0].summary += " edited";

  await box.fill(JSON.stringify(good, null, 2));
  await expect(page.locator("#save")).toBeEnabled();

  // A valid edit followed by broken text must not leave Save on: it would save the older parse.
  await box.fill("{ broken");
  await expect(page.locator("#save")).toBeDisabled();
  await expect(page.locator("#status")).toContainText("not valid");

  await box.fill(JSON.stringify(good, null, 2));
  await expect(page.locator("#save")).toBeEnabled();
  await expect(page.locator("#status")).toHaveText("Unsaved changes.");

  // Leaving the raw view clears the stale warning and reflects the last valid data.
  await box.fill("{ broken");
  await page.locator("#mode-form").click();
  await expect(page.locator("#errors")).toBeEmpty();
  await expect(page.locator("#status")).toHaveText("Unsaved changes.");
});
