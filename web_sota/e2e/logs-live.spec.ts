import { expect, type Page, test } from "@playwright/test";

// Live view of the Logs page. /api/logs is answered here with the same filter, sort and
// paging rules as src/onenote_mcp/activity_log.py.
// Needs a browser: `bunx playwright install chromium`.

type Entry = {
  id: string;
  timestamp: string;
  level: string;
  kind: string;
  detail: string;
};

async function openLogs(page: Page, count: number) {
  const log: Entry[] = [];
  const add = (n: number) => {
    for (let i = 0; i < n; i++) {
      const no = log.length + 1;
      log.push({
        id: `1800000000.${String(no).padStart(6, "0")}.abcdef`,
        timestamp: "2027-01-15T08:00:00",
        level: "INFO",
        kind: "server",
        detail: `row ${no}`,
      });
    }
  };
  add(count);
  await page.route("**/api/logs?*", async (route) => {
    const q = new URL(route.request().url()).searchParams;
    const limit = Number(q.get("limit"));
    const offset = Number(q.get("offset"));
    const after = q.get("after_id");
    const rows = log.filter((e) => !after || e.id > after);
    if (q.get("sort") === "desc") rows.reverse();
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: { entries: rows.slice(offset, offset + limit), total: rows.length },
    });
  });
  await page.clock.install();
  await page.goto("/logging");
  await expect(rowsOf(page)).toHaveCount(Math.min(count, 50));
  return add;
}

const rowsOf = (page: Page) => page.getByText(/^row \d+$/);

async function poll(page: Page, times = 1) {
  for (let i = 0; i < times; i++) {
    const answered = page.waitForResponse("**/api/logs?*");
    await page.clock.runFor(2000);
    await answered;
  }
}

const range = (from: number, to: number) =>
  Array.from({ length: from - to + 1 }, (_, i) => `row ${from - i}`);

test("live view does not repeat rows when nothing new was logged", async ({
  page,
}) => {
  await openLogs(page, 5);
  await page.getByRole("button", { name: "Tail" }).click();
  await poll(page, 4);
  await expect(rowsOf(page)).toHaveText(range(5, 1));
  await expect(page.getByText("5 entries")).toBeVisible();
});

test("live view puts new rows on top, newest first", async ({ page }) => {
  const add = await openLogs(page, 5);
  await page.getByRole("button", { name: "Tail" }).click();
  await poll(page);
  add(3);
  await poll(page, 2);
  await expect(rowsOf(page)).toHaveText(range(8, 1));
  await expect(page.getByText("8 entries")).toBeVisible();
});

test("live view loses no rows when more than one page arrives between polls", async ({
  page,
}) => {
  const add = await openLogs(page, 5);
  await page.getByRole("button", { name: "Tail" }).click();
  add(120);
  await poll(page, 4);
  await expect(rowsOf(page)).toHaveText(range(125, 1));
  await expect(page.getByText("125 entries")).toBeVisible();
});
