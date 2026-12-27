// Android's back button: an open popup closes before the screen changes.
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(new URL("../package.json", import.meta.url));
const { chromium } = require("@playwright/test");
const code = require("typescript").transpile(fs.readFileSync(new URL("src/back.ts", import.meta.url), "utf8").replace("export ", ""), { target: 99 });
const browser = await chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {});
const page = await browser.newPage();
await page.setContent("<dialog>hi</dialog>");
await page.addScriptTag({ content: code });
const result = await page.evaluate(async () => {
  let exits = 0; const d = document.querySelector("dialog"); d.showModal();
  goBack(false, () => exits++);
  const closedFirst = !d.open && exits === 0;
  goBack(false, () => exits++);
  return closedFirst && exits === 1;
});
console.log(result ? "PASS back button" : "FAIL back button");
await browser.close(); process.exit(result ? 0 : 1);
