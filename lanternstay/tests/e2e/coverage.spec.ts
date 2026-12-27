import Database from "better-sqlite3";
import { checkPage, date, expect, isPhone, payWith, test, toPayment, register, continueToPayment } from "./helpers";

test("the countdown ends and offers a way back", async ({ page }) => {
  await page.clock.install();
  await toPayment(page, isPhone(page) ? 190 : 180);
  await page.clock.fastForward("15:05");
  await expect(page.getByText("Your 15-minute hold ended.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pay \$/ })).toHaveCount(0);
});

test("a price change is shown and has to be accepted", async ({ page }) => {
  const offset = isPhone(page) ? 210 : 200;
  await page.goto(`/hotels/galata-steps-hotel/rooms?checkIn=${date(offset)}&checkOut=${date(offset + 2)}&guests=2`);
  if (await page.getByRole("heading", { name: "We can't find that page" }).isVisible()) throw new Error("hotel slug changed");
  await page.getByRole("button", { name: /^Select / }).first().click();
  await page.getByRole("button", { name: /^Continue/ }).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Sign in to continue" }).click();
  await register(page);
  await page.getByLabel("Phone").fill("+1 555 010 0199");
  await page.getByLabel("Country").selectOption("Sweden");
  await page.getByRole("button", { name: "Review booking" }).click();
  await expect(page.getByRole("heading", { name: "Check everything over" })).toBeVisible();

  const db = new Database("data/e2e.db");
  const before = db.prepare("select base_price_cents c, id from room_types where hotel_id = (select id from hotels where slug = 'galata-steps-hotel')").all() as { c: number; id: number }[];
  const set = db.prepare("update room_types set base_price_cents = ? where id = ?");
  try {
    for (const r of before) set.run(r.c + 1000, r.id);
    await page.reload();
    await expect(page.getByText(/The price changed from/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue to payment" })).toHaveCount(0);
    await checkPage(page, "state-price-changed");
    await page.getByRole("button", { name: "Accept new price" }).click();
    await continueToPayment(page);
    await expect(page.getByRole("timer")).toBeVisible();
  } finally {
    for (const r of before) set.run(r.c, r.id);
    db.close();
  }
});

test("twenty people after the last rooms: no room is sold twice", async ({ playwright, baseURL, page }) => {
  const offset = isPhone(page) ? 230 : 220;
  const stay = { checkIn: date(offset), checkOut: date(offset + 2) };
  const people = await Promise.all(Array.from({ length: 20 }, async (_, i) => {
    const api = await playwright.request.newContext({ baseURL });
    await api.post("/api/auth/register", { data: { firstName: "R", lastName: "Ush", email: `crowd${offset}-${i}-${Date.now()}@example.com`, password: "a-long-password-1" } });
    const { rooms } = await (await api.get(`/api/hotels/casa-do-miradouro/availability?checkIn=${stay.checkIn}&checkOut=${stay.checkOut}`)).json();
    const room = rooms[1]; // two physical rooms
    await api.put("/api/draft", { data: { ...stay, hotelSlug: "casa-do-miradouro", guests: 2, roomTypeId: room.id, ratePlanId: room.rates[0].id, quantity: 1 } });
    await api.put("/api/draft/guest", { data: { firstName: "R", lastName: "Ush", email: "r@example.com", phone: "+15550100000", country: "Sweden", arrival: "After 21:00" } });
    return { api, total: room.rates[0].quote.totalCents as number };
  }));
  const codes = await Promise.all(people.map(async (p) => (await p.api.post("/api/bookings", { data: { acceptTerms: true, expectedTotalCents: p.total } })).status()));
  expect(codes.filter((c) => c === 200)).toHaveLength(2);
  expect(codes.filter((c) => c === 409)).toHaveLength(18);
  await Promise.all(people.map((p) => p.api.dispose()));
});

test("dialogs and error states are accessible", async ({ page }) => {
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Sign in to continue" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign in", exact: true }).click();
  await checkPage(page, "state-sign-in-errors");
  await page.getByRole("dialog").getByLabel("Email").fill("demo@lanternstay.test");
  await page.getByRole("dialog").getByLabel("Password").fill("DemoStay2027!");
  await page.getByRole("dialog").getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("tab", { name: /^Past/ }).click();
  await checkPage(page, "state-past-bookings");
  await page.goto("/hotels/casa-do-miradouro");
  await page.getByRole("button", { name: "All 5 images" }).click();
  await checkPage(page, "state-gallery");
  await page.goto("/");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await checkPage(page, "state-search-errors");
});

test("tablet and in-between widths hold together", async ({ page }) => {
  test.skip(isPhone(page), "sets its own widths");
  test.setTimeout(150_000);
  await toPayment(page, 240);
  const steps = ["/", "/search?destination=Lisbon", "/hotels/casa-do-miradouro", `/hotels/casa-do-miradouro/rooms?checkIn=${date(245)}&checkOut=${date(248)}`, "/booking/guest", "/booking/review", "/booking/payment"];
  const check = async (paths: string[]) => {
    for (const width of [320, 768, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      for (const [i, path] of paths.entries()) {
        await page.goto(path);
        await checkPage(page, `w${width}-${i}-${paths.length}`);
        const clipped = await page.locator('input[type="date"], [role="tab"]').filter({ visible: true }).evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > window.innerWidth).length);
        expect(clipped, `${path} at ${width}: clipped fields`).toBe(0);
      }
    }
  };
  await check(steps);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/booking/payment");
  await payWith(page, "Payment succeeds");
  await expect(page.getByTestId("reference")).toBeVisible();
  await check([page.url(), "/bookings", "/account"]);
});
