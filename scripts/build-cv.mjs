// Turns cv/cv.html into public/kelvin-njoro-owino-cv.pdf (the "Download CV" file).
// Run with: npm run cv
// Needs a Chromium for Playwright; if it's missing: npx playwright install chromium
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const source = new URL("../cv/cv.html", import.meta.url);
const output = fileURLToPath(new URL("../public/kelvin-njoro-owino-cv.pdf", import.meta.url));

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(source.href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: output, format: "A4", preferCSSPageSize: true, printBackground: true });
  console.log(`CV written to ${output}`);
} finally {
  await browser.close();
}
