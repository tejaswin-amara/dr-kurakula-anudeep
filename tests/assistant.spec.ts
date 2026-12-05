// The Ask assistant in a real browser, with /api/assistant and its health check mocked by route
// interception: hidden when off, loads on intent only, focus handling, every state, axe in both themes
// with the sheet open, and no CSP violations while an answer streams.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { answerEvents, encodeEvent } from "../server/assistant/agui";

const answer = (over: Partial<Parameters<typeof answerEvents>[0]> = {}) =>
  answerEvents({
    threadId: "t",
    runId: "r1",
    messageId: "m1",
    answer: "The Fuzzy-RL controller reached an average efficiency of 97.34% on dSPACE hardware.",
    citations: ["result.hil-efficiency"],
    cards: [{ type: "result", id: "result.hil-efficiency" }],
    refused: false,
    ...over,
  })
    .map(encodeEvent)
    .join("");

async function mock(page: Page, opts: { enabled?: boolean; body?: string; status?: number } = {}) {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(new URL(r.url()).pathname));
  await page.route("**/api/assistant/health", (r) =>
    r.fulfill({ json: { enabled: opts.enabled ?? true } }),
  );
  await page.route("**/api/assistant", (r) =>
    r.fulfill({
      status: opts.status ?? 200,
      contentType: "text/event-stream",
      body: opts.body ?? answer(),
    }),
  );
  return requests;
}
const ask = (page: Page) => page.getByRole("button", { name: "Ask", exact: true });
const sheet = (page: Page) => page.getByRole("dialog", { name: "Ask about the research" });
const chunkLoaded = (requests: string[]) =>
  requests.some((p) => /\/Assistant\.[\w-]+\.js$/.test(p));

test.describe("availability", () => {
  test("the Ask button stays hidden when the health check says off", async ({ page }) => {
    const requests = await mock(page, { enabled: false });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(ask(page)).toBeHidden();
    expect(chunkLoaded(requests)).toBe(false);
  });

  test("the Ask button stays hidden when the endpoint is missing (static host)", async ({
    page,
  }) => {
    await page.route("**/api/assistant/health", (r) =>
      r.fulfill({ status: 404, body: "Not found" }),
    );
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(ask(page)).toBeHidden();
  });

  test("/ask explains that the assistant is off", async ({ page }) => {
    await mock(page, { enabled: false });
    await page.goto("/ask");
    await expect(
      page.getByText("The assistant is not available on this version of the site"),
    ).toBeVisible();
    await expect(
      page.locator("#ask-offline").getByRole("link", { name: "kurakulaanudeep@gmail.com" }),
    ).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your question" })).toHaveCount(0);
  });
});

test.describe("sheet", () => {
  test("loads its code on intent only, then opens, traps focus, closes on Escape and returns focus", async ({
    page,
  }) => {
    const requests = await mock(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(ask(page)).toBeVisible();
    expect(chunkLoaded(requests)).toBe(false);
    await ask(page).click();
    await expect(sheet(page)).toBeVisible();
    expect(chunkLoaded(requests)).toBe(true);
    await expect(page.getByRole("textbox", { name: "Your question" })).toBeFocused();
    // Focus stays inside the dialog while tabbing.
    for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("dialog"))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
    await expect(ask(page)).toBeFocused();
  });

  test("prefetches the code when the button gets focus", async ({ page }) => {
    const requests = await mock(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).focus();
    await expect.poll(() => chunkLoaded(requests)).toBe(true);
    await expect(sheet(page)).toBeHidden();
  });

  test("answers a starter question with its source and a card that shows verified data", async ({
    page,
  }) => {
    await mock(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).click();
    await sheet(page).getByRole("button", { name: "What did the Ph.D. thesis find?" }).click();
    const log = sheet(page).getByRole("log");
    await expect(log).toContainText("97.34%");
    await expect(log.getByRole("link", { name: "Research" })).toHaveAttribute(
      "href",
      "/research/hess-protection#ch4",
    );
    const card = log.getByRole("link", { name: /Result.*97\.34%/ });
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute("href", "/research/hess-protection#ch4");
    // Enter sends, Shift+Enter adds a line.
    const box = sheet(page).getByRole("textbox", { name: "Your question" });
    await box.fill("first line");
    await box.press("Shift+Enter");
    await box.type("second line");
    await expect(box).toHaveValue("first line\nsecond line");
    await box.press("Enter");
    await expect(log).toContainText("second line");
    await sheet(page).getByRole("button", { name: "Clear conversation" }).click();
    await expect(log).toContainText("Answers come only from this site");
  });

  test("shows the sending state with a Stop button", async ({ page }) => {
    await mock(page);
    await page.route("**/api/assistant", async () => {
      await new Promise((r) => setTimeout(r, 60_000));
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).click();
    await sheet(page).getByRole("textbox", { name: "Your question" }).fill("Slow question");
    await page.keyboard.press("Enter");
    await expect(sheet(page).getByRole("status")).toHaveText("Thinking…");
    await sheet(page).getByRole("button", { name: "Stop" }).click();
    await expect(sheet(page).getByRole("button", { name: "Send" })).toBeVisible();
    await expect(sheet(page).getByRole("alert")).toHaveCount(0);
  });

  test("shows a refusal with an email link", async ({ page }) => {
    await mock(page, {
      body: answer({
        answer: "The site does not cover that. Please use the Contact page.",
        citations: [],
        cards: [{ type: "page", id: "page.contact" }],
        refused: true,
      }),
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).click();
    await sheet(page).getByRole("textbox", { name: "Your question" }).fill("Who wins the cup?");
    await page.keyboard.press("Enter");
    await expect(sheet(page).getByRole("link", { name: "Email Dr. Anudeep" })).toBeVisible();
    await expect(sheet(page).getByRole("link", { name: /Page.*Contact/ })).toBeVisible();
  });

  for (const [label, status, code, text, retry] of [
    [
      "rate limited",
      429,
      "rate_limited",
      "You have asked several questions in a short time. Try again in a minute.",
      false,
    ],
    [
      "timeout",
      504,
      "timeout",
      "Unable to answer right now. Try again, or read the research pages.",
      true,
    ],
    [
      "upstream",
      502,
      "upstream",
      "Unable to answer right now. Try again, or read the research pages.",
      true,
    ],
  ] as const) {
    test(`shows the ${label} state`, async ({ page }) => {
      await mock(page, { status, body: encodeEvent({ type: "RUN_ERROR", code, message: "x" }) });
      await page.goto("/", { waitUntil: "networkidle" });
      await ask(page).click();
      await sheet(page).getByRole("textbox", { name: "Your question" }).fill("A question");
      await page.keyboard.press("Enter");
      await expect(sheet(page).getByRole("alert")).toContainText(text);
      await expect(sheet(page).getByRole("button", { name: "Try again" })).toHaveCount(
        retry ? 1 : 0,
      );
    });
  }

  test("shows the offline state and recovers with Try again", async ({ page }) => {
    await mock(page);
    let online = false;
    await page.route("**/api/assistant", (r) =>
      online
        ? r.fulfill({ status: 200, contentType: "text/event-stream", body: answer() })
        : r.abort("internetdisconnected"),
    );
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).click();
    await sheet(page).getByRole("textbox", { name: "Your question" }).fill("A question");
    await page.keyboard.press("Enter");
    await expect(sheet(page).getByRole("alert")).toContainText("You appear to be offline");
    online = true;
    await sheet(page).getByRole("button", { name: "Try again" }).click();
    await expect(sheet(page).getByRole("log")).toContainText("97.34%");
    await expect(sheet(page).getByRole("alert")).toHaveCount(0);
  });

  test("slides in only when motion is allowed", async ({ page }) => {
    await mock(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).click();
    const name = await sheet(page).evaluate((el) => getComputedStyle(el).animationName);
    expect(name).toBe("none");
    await page.keyboard.press("Escape");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await ask(page).click();
    expect(await sheet(page).evaluate((el) => getComputedStyle(el).animationName)).toBe(
      "ask-slide",
    );
  });
});

test.describe("/ask page", () => {
  test("mounts the panel on load when the assistant is on and answers", async ({ page }) => {
    await mock(page);
    await page.goto("/ask");
    await expect(
      page.getByRole("heading", { level: 1, name: "Ask about the research" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Which papers won best paper awards?" }).click();
    await expect(page.getByRole("log")).toContainText("97.34%");
    await expect(ask(page)).toHaveCount(0);
  });
});

test.describe("quality", () => {
  for (const scheme of ["light", "dark"] as const) {
    test(`axe is clean with the sheet open and an answer shown (${scheme})`, async ({ page }) => {
      await mock(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/", { waitUntil: "networkidle" });
      await ask(page).click();
      await sheet(page).getByRole("button", { name: "What did the Ph.D. thesis find?" }).click();
      await expect(sheet(page).getByRole("log")).toContainText("97.34%");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    });
    test(`axe is clean on /ask (${scheme})`, async ({ page }) => {
      await mock(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/ask", { waitUntil: "networkidle" });
      await expect(page.getByRole("textbox", { name: "Your question" })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    });
  }

  test("has no CSP violation while an answer streams", async ({ page }) => {
    await mock(page);
    await page.addInitScript(() => {
      const w = window as unknown as { __csp: string[] };
      w.__csp = [];
      document.addEventListener("securitypolicyviolation", (e) =>
        w.__csp.push(e.violatedDirective),
      );
    });
    const consoleErrors: string[] = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).click();
    await sheet(page).getByRole("button", { name: "What did the Ph.D. thesis find?" }).click();
    await expect(sheet(page).getByRole("log")).toContainText("97.34%");
    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(consoleErrors.filter((t) => /Content Security Policy/i.test(t))).toEqual([]);
  });

  test("adds no inline style attribute to the page or the sheet", async ({ page }) => {
    await mock(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).click();
    await sheet(page).getByRole("button", { name: "What did the Ph.D. thesis find?" }).click();
    await expect(sheet(page).getByRole("log")).toContainText("97.34%");
    expect(await sheet(page).evaluate((el) => el.querySelectorAll("[style]").length)).toBe(0);
  });

  test("fits a 320 px screen without sideways scrolling", async ({ page }) => {
    await mock(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/", { waitUntil: "networkidle" });
    await ask(page).click();
    await sheet(page)
      .getByRole("button", { name: "What does the research group at KL University work on?" })
      .click();
    await expect(sheet(page).getByRole("log")).toContainText("97.34%");
    expect(await sheet(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});
