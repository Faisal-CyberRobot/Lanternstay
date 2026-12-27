import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";

/** Every test fails if a page logs an error, throws, or scrolls sideways where checked. */
export const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`uncaught ${e.message}`));
    // Failed requests that a test provokes on purpose (4xx) are logged by the browser itself.
    page.on("console", (m) => { if (m.type() === "error" && !/status of (401|404|409|400)/.test(m.text())) errors.push(m.text()); });
    await use(errors);
    expect(errors).toEqual([]);
  }, { auto: true }],
});
export { expect };

export const date = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
export const isPhone = (page: Page) => page.viewportSize()!.width < 500;

export async function checkPage(page: Page, label: string) {
  await expect(page.locator("h1")).toHaveCount(1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${label}: sideways scroll`).toBeLessThanOrEqual(0);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`), label).toEqual([]);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${isPhone(page) ? "m" : "d"}-${label}.png`, fullPage: true });
}

let n = 0;
export async function register(page: Page) {
  const email = `user${Date.now()}${n++}@example.com`;
  await page.getByRole("button", { name: "Create an account" }).click();
  const d = page.getByRole("dialog");
  await d.getByLabel("First name").fill("Nina");
  await d.getByLabel("Last name").fill("Tester");
  await d.getByLabel("Email").fill(email);
  await d.getByLabel("Password").fill("a-long-password-1");
  await d.getByRole("button", { name: "Create account" }).click();
  await expect(d).toBeHidden();
  return email;
}

/** From a hotel's room page to the review page, creating an account on the way. */
export async function toReview(page: Page, offset: number, rate = "Flexible") {
  await page.goto(`/hotels/casa-do-miradouro/rooms?checkIn=${date(offset)}&checkOut=${date(offset + 3)}&guests=2`);
  await page.getByRole("button", { name: `Select Classic double, ${rate} rate` }).click();
  await page.getByRole("button", { name: /^Continue/ }).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Sign in to continue" }).click();
  const email = await register(page);
  await page.getByLabel("Phone").fill("+1 555 010 0199");
  await page.getByLabel("Country").selectOption("Sweden");
  await page.getByRole("button", { name: "Review booking" }).click();
  await expect(page.getByRole("heading", { name: "Check everything over" })).toBeVisible();
  return email;
}
export async function continueToPayment(page: Page) {
  await page.getByLabel(/I accept/).check();
  await page.getByRole("button", { name: "Continue to payment" }).click();
}
export async function toPayment(page: Page, offset: number) {
  await toReview(page, offset);
  await continueToPayment(page);
  await expect(page.getByRole("heading", { name: "Pay for your stay" })).toBeVisible();
}
export async function payWith(page: Page, card: "Payment succeeds" | "Card declined") {
  await page.locator(".rate", { hasText: card }).getByRole("button").click();
  await page.getByRole("button", { name: /^Pay \$/ }).click();
}
