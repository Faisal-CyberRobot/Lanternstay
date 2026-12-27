import { date, expect, isPhone, payWith, test, toPayment } from "./helpers";

test("the remaining buttons do what they say", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await toPayment(page, isPhone(page) ? 260 : 250);
  await payWith(page, "Payment succeeds");
  const reference = await page.getByTestId("reference").innerText();

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByText("Reference copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(reference);
  await page.evaluate(() => { window.print = () => { document.body.dataset.printed = "yes"; }; });
  await page.getByRole("button", { name: "Print confirmation" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-printed", "yes");

  await page.goto("/bookings");
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByRole("button", { name: "Keep booking" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto("/search?destination=Lisbon&checkIn=2020-01-01&checkOut=2020-01-02");
  await page.getByRole("link", { name: "Use suggested dates" }).click();
  await expect(page.getByRole("heading", { name: "6 hotels in Lisbon" })).toBeVisible();

  await page.goto(`/hotels/casa-do-miradouro?checkIn=${date(30)}&checkOut=${date(33)}`);
  await page.getByLabel("Guests").selectOption("4");
  await page.getByRole("button", { name: "Update dates" }).click();
  await expect(page).toHaveURL(/guests=4/);
  await page.getByRole("button", { name: "All 5 images" }).click();
  await page.getByRole("button", { name: "Previous" }).click();
  await expect(page.getByRole("dialog")).toContainText("Image 5 of 5");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  // Sign out from the header menu.
  await page.goto("/");
  await page.getByRole("button", { name: isPhone(page) ? "Open menu" : "Nina" }).click();
  await page.getByRole("navigation", { name: "Account" }).getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("Signed out")).toBeVisible();
  await page.goto("/account");
  await expect(page.getByRole("button", { name: "Sign in to continue" })).toBeVisible();
});
