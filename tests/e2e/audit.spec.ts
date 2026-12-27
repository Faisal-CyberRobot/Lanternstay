import { continueToPayment, date, expect, isPhone, test, toReview } from "./helpers";

test("a saved room choice still works after the party gets bigger", async ({ page }) => {
  const offset = isPhone(page) ? 270 : 260;
  await toReview(page, offset);
  await page.goto(`/hotels/casa-do-miradouro/rooms?checkIn=${date(offset)}&checkOut=${date(offset + 3)}&guests=6`);
  await page.getByRole("button", { name: /^Continue/ }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Who's staying?" })).toBeVisible();
});

test("your own held room is not shown as sold out on the hotel page", async ({ page }) => {
  const offset = isPhone(page) ? 290 : 280;
  const stay = `checkIn=${date(offset)}&checkOut=${date(offset + 3)}&guests=2`;
  await toReview(page, offset);
  // Take both Deluxe doubles, hold them, then look at the hotel page again.
  await page.goto(`/hotels/casa-do-miradouro/rooms?${stay}`);
  await page.getByRole("button", { name: "Select Deluxe double, Flexible rate" }).click();
  await page.getByRole("article", { name: "Deluxe double" }).getByLabel("Rooms").selectOption("2");
  await page.getByRole("button", { name: /^Continue/ }).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Review booking" }).click();
  await continueToPayment(page);
  await expect(page.getByRole("heading", { name: "Pay for your stay" })).toBeVisible();
  await page.goto(`/hotels/casa-do-miradouro?${stay}`);
  await expect(page.getByRole("group", { name: "Room types" }).getByText("Sold out")).toHaveCount(0);
});
