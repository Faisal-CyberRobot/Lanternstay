import { checkPage, continueToPayment, date, expect, isPhone, payWith, test, toPayment, toReview } from "./helpers";

test("steps can't be skipped and bad input is explained", async ({ page }) => {
  for (const path of ["/booking/guest", "/booking/review"]) {
    await page.goto(path);
    await expect(page.getByText("Choose a room first.")).toBeVisible();
  }
  await page.goto("/booking/payment");
  await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
  await page.goto("/search?destination=Atlantis");
  await expect(page.getByText("We don't have hotels there yet")).toBeVisible();
  await page.goto("/search?destination=Lisbon&checkIn=2020-01-01&checkOut=2020-01-02");
  await expect(page.getByText("Check-in can't be in the past")).toBeVisible();
  await page.goto(`/hotels/casa-do-miradouro/rooms?checkIn=${date(10)}&checkOut=${date(8)}`);
  await expect(page.getByText("Those dates are no longer valid")).toBeVisible();
  await page.goto("/search?destination=Lisbon&facilities=spa&max=50");
  await expect(page.getByRole("heading", { name: "No hotels match" })).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page.getByRole("heading", { name: "6 hotels in Lisbon" })).toBeVisible();
  await page.goto("/search");
  await checkPage(page, "02-search-start");
  const missing = await page.goto("/hotels/no-such-hotel");
  expect(missing!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We can't find that page" })).toBeVisible();
});

test("the API refuses invalid and cross-site requests", async ({ request }) => {
  expect((await request.post("/api/bookings", { data: {} })).status()).toBe(401);
  expect((await request.put("/api/draft", { data: { hotelSlug: "casa-do-miradouro" } })).status()).toBe(400);
  expect((await request.post("/api/auth/login", { data: { email: "a@b.co", password: "x" }, headers: { origin: "https://evil.example" } })).status()).toBe(403);
  expect((await request.post("/api/auth/login", { form: { email: "a@b.co" } })).status()).toBe(415);
});

test("someone else's booking can't be seen", async ({ page, browser }) => {
  await toPayment(page, isPhone(page) ? 70 : 60);
  await payWith(page, "Payment succeeds");
  await expect(page.getByTestId("reference")).toBeVisible();
  const url = page.url();
  const other = await (await browser.newContext()).newPage();
  await other.goto(url);
  await expect(other.getByRole("heading", { name: "Sign in to see this booking" })).toBeVisible();
  await other.context().close();
});

test("a room sold while reviewing is reported, and guest details are kept", async ({ page, playwright, baseURL }) => {
  const offset = isPhone(page) ? 100 : 90;
  await toReview(page, offset);

  // Another guest takes all five Classic doubles for the same nights.
  const other = await playwright.request.newContext({ baseURL });
  const stay = { checkIn: date(offset), checkOut: date(offset + 3) };
  await other.post("/api/auth/register", { data: { firstName: "O", lastName: "Ther", email: `rush${Date.now()}@example.com`, password: "a-long-password-1" } });
  const { rooms } = await (await other.get(`/api/hotels/casa-do-miradouro/availability?checkIn=${stay.checkIn}&checkOut=${stay.checkOut}`)).json();
  const room = rooms[0];
  expect((await other.put("/api/draft", { data: { ...stay, hotelSlug: "casa-do-miradouro", guests: 8, roomTypeId: room.id, ratePlanId: room.rates[0].id, quantity: 4 } })).ok()).toBe(true);
  await other.put("/api/draft/guest", { data: { firstName: "O", lastName: "Ther", email: "o@example.com", phone: "+15550100000", country: "Sweden", arrival: "After 21:00" } });
  expect((await other.post("/api/bookings", { data: { acceptTerms: true, expectedTotalCents: room.rates[0].quote.totalCents * 4 } })).ok()).toBe(true);

  // Exactly one Classic double is left: a third guest takes it.
  const third = await playwright.request.newContext({ baseURL });
  await third.post("/api/auth/register", { data: { firstName: "F", lastName: "Ourth", email: `fourth${Date.now()}@example.com`, password: "a-long-password-1" } });
  expect((await third.put("/api/draft", { data: { ...stay, hotelSlug: "casa-do-miradouro", guests: 2, roomTypeId: room.id, ratePlanId: room.rates[0].id, quantity: 1 } })).ok()).toBe(true);
  await third.put("/api/draft/guest", { data: { firstName: "F", lastName: "Ourth", email: "f@example.com", phone: "+15550100000", country: "Sweden", arrival: "After 21:00" } });
  const price = (await (await third.get("/api/draft")).json()).draft.totalCents;
  expect((await third.post("/api/bookings", { data: { acceptTerms: true, expectedTotalCents: price } })).ok()).toBe(true);

  await continueToPayment(page);
  await expect(page.getByText("for these dates was just booked")).toBeVisible();
  await page.getByRole("link", { name: "See available rooms" }).click();
  await expect(page.getByRole("article", { name: "Classic double" })).toContainText("Sold out for your dates");
  await page.goto("/booking/guest");
  await expect(page.getByLabel("Phone")).toHaveValue("+1 555 010 0199");
  await other.dispose(); await third.dispose();
});

test("every internal link leads to a working page", async ({ page }) => {
  const seen = new Set<string>();
  for (const start of ["/", "/search?destination=Kyoto", "/hotels/hana-machiya-house", "/bookings", "/account"]) {
    await page.goto(start);
    for (const href of await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) seen.add(href);
  }
  expect(seen.size).toBeGreaterThan(15);
  for (const href of seen) expect((await page.request.get(href)).status(), href).toBe(200);
  const images = await page.evaluate(() => [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src));
  expect(images).toEqual([]);
});

test("junk in the web address never crashes a page", async ({ page }) => {
  for (const path of ["/search?destination=Lisbon&checkIn=abc", "/search?destination=Lisbon&checkOut=9999-99-99", "/search?checkIn=abc"]) {
    await page.goto(path);
    await expect(page.getByRole("button", { name: /Update search|^Search$/ }), path).toBeVisible();
    await expect(page.getByRole("heading", { name: "Something went wrong" }), path).toHaveCount(0);
  }
  for (const path of ["/search?destination=Lisbon&sort=__proto__", "/hotels/casa-do-miradouro?notice=toString", "/hotels/casa-do-miradouro?notice=__proto__"]) {
    expect((await page.goto(path))!.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
  }
});
