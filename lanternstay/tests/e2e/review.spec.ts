import { date, expect, isPhone, test, toPayment } from "./helpers";

// Each test reproduces a fault found in code review.
const rooms = (offset: number) => `/hotels/casa-do-miradouro/rooms?checkIn=${date(offset)}&checkOut=${date(offset + 3)}&guests=2`;
const next = (page: import("@playwright/test").Page) => page.getByRole("button", { name: /^Continue/ }).filter({ visible: true }).first().click();

test("going back to rooms doesn't show your own held room as sold out", async ({ page }) => {
  const offset = isPhone(page) ? 130 : 120;
  await page.goto(rooms(offset));
  await page.getByRole("button", { name: "Select Deluxe double, Flexible rate" }).click();
  await page.getByLabel("Rooms").selectOption("2"); // both Deluxe rooms
  await next(page);
  await page.getByRole("button", { name: "Sign in to continue" }).click();
  await (await import("./helpers")).register(page);
  await page.getByLabel("Phone").fill("+1 555 010 0199");
  await page.getByLabel("Country").selectOption("Sweden");
  await page.getByRole("button", { name: "Review booking" }).click();
  await page.getByLabel(/I accept/).check();
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.goto(rooms(offset));
  await expect(page.getByRole("article", { name: "Deluxe double" })).not.toContainText("Sold out");
});

test("after changing the room, payment can't charge for the old one", async ({ page }) => {
  await toPayment(page, isPhone(page) ? 150 : 140);
  await page.goto(rooms(isPhone(page) ? 150 : 140));
  await page.getByRole("button", { name: "Select Deluxe double, Flexible rate" }).click();
  await next(page);
  await expect(page).toHaveURL(/booking\/guest/);
  await page.goto("/booking/payment");
  await expect(page).toHaveURL(/booking\/review/);
});

test("another account doesn't inherit the last guest's details", async ({ page, context }) => {
  await toPayment(page, isPhone(page) ? 170 : 160);
  await context.clearCookies({ name: "ls_session" }); // the session ran out without signing out
  await page.goto("/booking/guest");
  await page.getByRole("button", { name: "Sign in to continue" }).click();
  await (await import("./helpers")).register(page);
  await expect(page.getByLabel("Phone")).toHaveValue("");
});

test("clicking the padding inside a dialog keeps it open", async ({ page }) => {
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Sign in to continue" }).click();
  await page.getByRole("dialog").click({ position: { x: 8, y: 8 } });
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a request from a sandboxed page is refused, not crashed", async ({ request }) => {
  expect((await request.post("/api/auth/logout", { data: {}, headers: { origin: "null" } })).status()).toBe(403);
});

test("a party needing two rooms is told the price is per room", async ({ page }) => {
  await page.goto(`/search?destination=Lisbon&checkIn=${date(30)}&checkOut=${date(33)}&guests=4&sort=price-asc`);
  await expect(page.locator("article").filter({ hasText: "2 rooms" }).first()).toContainText("a room a night");
});
