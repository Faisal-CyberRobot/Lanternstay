import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

it("has exactly the 10 planned pages", () => {
  const app = path.join(process.cwd(), "app");
  const pages = (fs.readdirSync(app, { recursive: true }) as string[]).map((f) => f.replaceAll("\\", "/")).filter((f) => /(^|\/)page\.tsx$/.test(f)).map((f) => "/" + f.replace(/\/?page\.tsx$/, "")).sort();
  expect(pages).toEqual(["/", "/account", "/booking/confirmation/[reference]", "/booking/guest", "/booking/payment", "/booking/review", "/bookings", "/hotels/[slug]", "/hotels/[slug]/rooms", "/search"]);
});
