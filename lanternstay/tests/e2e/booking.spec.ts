import { checkPage, date, expect, isPhone, payWith, register, test } from "./helpers";

test("search to confirmation, then My Bookings and Profile", async ({ page }) => {
  const offset = isPhone(page) ? 40 : 20;
  await page.goto("/");
  await checkPage(page, "01-home");
  // Phone-only controls stay off the desktop, and the reverse.
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible({ visible: isPhone(page) });

  // Submitting nothing explains every problem.
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("Choose a destination")).toBeVisible();
  await expect(page.getByText("Choose a check-in date")).toBeVisible();
  await expect(page.getByLabel("Destination", { exact: true })).toBeFocused();

  await page.getByLabel("Destination", { exact: true }).fill("Lisbon");
  await page.getByLabel("Check-in").fill(date(offset));
  await page.getByLabel("Check-out").fill(date(offset + 3));
  await page.getByLabel("Guests").selectOption("2");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("heading", { name: "6 hotels in Lisbon" })).toBeVisible();
  await checkPage(page, "02-search");
  await expect(page.getByRole("button", { name: /^Filters/ })).toBeVisible({ visible: isPhone(page) });

  // Filter and sort.
  if (isPhone(page)) await page.getByRole("button", { name: /^Filters/ }).click();
  const scope = isPhone(page) ? page.getByRole("dialog") : page.getByRole("complementary", { name: "Filters" });
  await scope.getByLabel(/4 stars/).check();
  await expect(page).toHaveURL(/stars=4/);
  await scope.getByLabel("To").fill("150");
  await scope.getByRole("button", { name: "Apply price" }).click();
  await expect(page).toHaveURL(/max=150/);
  if (isPhone(page)) await page.getByRole("button", { name: /^Show \d+ hotels/ }).click();
  await expect(page.locator("article").first()).toContainText("Casa do Miradouro");
  await page.getByLabel("Sort by").selectOption("price-desc");
  await expect(page).toHaveURL(/sort=price-desc/);
  await page.reload();
  await expect(page.getByLabel("Sort by")).toHaveValue("price-desc");

  await page.getByRole("link", { name: "View Casa do Miradouro" }).click();
  await expect(page.getByRole("heading", { name: "Casa do Miradouro", level: 1 })).toBeVisible();
  await checkPage(page, "03-hotel");
  await page.getByRole("button", { name: "All 5 images" }).filter({ visible: true }).click().catch(async () => page.getByRole("button", { name: /^Enlarge image/ }).first().click());
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("dialog")).toContainText("Image 2 of 5");
  await page.keyboard.press("Escape");

  await page.getByRole("link", { name: "Choose a room" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Choose your room" })).toBeVisible();
  await page.getByRole("button", { name: "Continue to guest details" }).click();
  await expect(page.getByText("Select a room rate to continue.")).toBeVisible();
  await page.getByRole("button", { name: "Select Deluxe double, Flexible rate" }).click();
  await checkPage(page, "04-rooms");
  await page.getByRole("button", { name: "Continue to guest details" }).click();

  await expect(page).toHaveURL(/booking\/guest/);
  await page.getByRole("button", { name: "Sign in to continue" }).click();
  await register(page);
  await expect(page.getByLabel("First name")).toHaveValue("Nina");

  // Guest validation.
  await page.getByLabel("Email").fill("nina@nowhere");
  await page.getByRole("button", { name: "Review booking" }).click();
  await expect(page.getByText("Enter a full email address")).toBeVisible();
  await expect(page.getByText("Enter a phone number with 7 to 15 digits")).toBeVisible();
  await page.getByLabel("Email").fill("nina@example.com");
  await expect(page.getByText("Enter a full email address")).toBeHidden(); // clears once edited
  await expect(page.getByRole("list", { name: "Booking steps" }).locator("b")).toHaveCount(4);
  for (const circle of await page.getByRole("list", { name: "Booking steps" }).locator("b").all()) await expect(circle).toBeVisible();
  await page.getByLabel("Phone").fill("+46 70 123 45 67");
  await page.getByLabel("Country").selectOption("Sweden");
  await page.getByLabel("Special requests (optional)").fill("High floor, please");
  await checkPage(page, "05-guest");
  await page.getByRole("button", { name: "Review booking" }).click();

  await expect(page.getByRole("heading", { name: "Check everything over" })).toBeVisible();
  await expect(page.getByText("High floor, please")).toBeVisible();
  await checkPage(page, "06-review");
  // Edit and come back: details are kept.
  await page.getByRole("link", { name: "Edit guest" }).click();
  await expect(page.getByLabel("Phone")).toHaveValue("+46 70 123 45 67");
  await page.getByRole("button", { name: "Review booking" }).click();
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.getByText("Accept the terms to continue")).toBeVisible();
  await page.getByLabel(/I accept/).check();
  await page.getByRole("button", { name: "Continue to payment" }).click();

  await expect(page.getByText("Simulated payment.")).toBeVisible();
  await checkPage(page, "07-payment");
  await page.reload(); // the hold survives a refresh
  await expect(page.getByRole("timer")).toContainText(/1[34]:\d\d/);
  await page.getByLabel("Card number").fill("4111 1111 1111 1111");
  await page.getByRole("button", { name: /^Pay \$/ }).click();
  await expect(page.getByText("Only the two test cards are accepted")).toBeVisible();
  await payWith(page, "Card declined");
  await expect(page.getByText("The card was declined.")).toBeVisible();
  await payWith(page, "Payment succeeds");

  await expect(page.getByText("Booking confirmed")).toBeVisible();
  const reference = await page.getByTestId("reference").innerText();
  expect(reference).toMatch(/^LS-[2-9A-Z]{6}$/);
  await checkPage(page, "08-confirmation");
  await page.goBack(); // can't pay again
  await expect(page).not.toHaveURL(/booking\/payment/);

  await page.goto("/bookings");
  const row = page.getByRole("article", { name: new RegExp(reference) });
  await expect(row).toContainText("Confirmed");
  await checkPage(page, "09-bookings");
  await row.getByRole("link", { name: "View details" }).click();
  await expect(page.getByTestId("reference")).toHaveText(reference);
  await page.goBack();
  await row.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByRole("status").getByText("Booking cancelled")).toBeVisible();
  await page.getByRole("tab", { name: "Cancelled (1)" }).click();
  await expect(row).toContainText("Cancelled");

  await page.goto("/account");
  await checkPage(page, "10-profile");
  await page.getByLabel("First name").fill("Ninette");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("First name")).toHaveValue("Ninette");
  await page.getByLabel("Current password").fill("wrong-password");
  await page.getByLabel("New password", { exact: true }).fill("another-password-2");
  await page.getByLabel("Repeat new password").fill("another-password-2");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Current password is incorrect")).toBeVisible();
  await page.getByLabel("Current password").fill("a-long-password-1");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).filter({ visible: true }).first().click();
  await page.goto("/bookings");
  await expect(page.getByRole("button", { name: "Sign in to continue" })).toBeVisible();
});
