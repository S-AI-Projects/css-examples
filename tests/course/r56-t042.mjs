import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { saveEvidence } from "./evidence.mjs";
import { startServer } from "./server.mjs";

const server = await startServer();
let browser;
const pageErrors = [];
const expected = {
  widths: [360, 1280],
  contentOrder: ["One November night", "Before that night"],
  horizontalOverflow: false,
  controls: 0,
};
const actual = [];
const screenshotDir = new URL("../../work/R56-T042/", import.meta.url);
await mkdir(fileURLToPath(screenshotDir), { recursive: true });

try {
  browser = await chromium.launch({ channel: "chrome", headless: true });

  for (const width of expected.widths) {
    const context = await browser.newContext({
      viewport: { width, height: 800 },
      deviceScaleFactor: 1,
    });
    try {
      const page = await context.newPage();
      page.on("pageerror", (error) => pageErrors.push(error.message));
      await page.goto(`${server.url}/learn/media-queries/or.html`, {
        waitUntil: "load",
      });

      const layout = await page.evaluate(() => {
        const paragraphs = [...document.querySelectorAll("body > p")];
        return {
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          text: paragraphs.map((paragraph) => paragraph.innerText.trim()),
          boxes: paragraphs.map((paragraph) => {
            const rect = paragraph.getBoundingClientRect();
            return { left: rect.left, right: rect.right, width: rect.width, height: rect.height };
          }),
          controls: document.querySelectorAll("button, input, select, textarea").length,
          color: getComputedStyle(document.body).color,
        };
      });

      assert.equal(layout.viewportWidth, width);
      assert.ok(layout.documentWidth <= width, `document overflows at ${width}px`);
      assert.ok(layout.bodyWidth <= width, `body overflows at ${width}px`);
      assert.equal(layout.text.length, 2);
      assert.ok(layout.text[0].startsWith(expected.contentOrder[0]));
      assert.ok(layout.text[1].startsWith(expected.contentOrder[1]));
      assert.ok(layout.boxes.every((box) => box.height > 0 && box.left >= 0 && box.right <= width));
      assert.equal(layout.controls, expected.controls);
      assert.equal(
        layout.color,
        width >= 600 ? "rgb(0, 0, 255)" : "rgb(0, 0, 0)",
        "the example's OR media query should keep its teaching behavior",
      );

      await page.screenshot({ path: fileURLToPath(new URL(`layout-${width}.png`, screenshotDir)) });
      actual.push(layout);
      await assert.deepEqual(pageErrors, [], "page should not raise uncaught errors");
    } finally {
      await context.close();
    }
  }

  await saveEvidence("R56-T042", browser, {
    inputs: { viewports: expected.widths.map((width) => `${width}x800`), deviceScaleFactor: 1 },
    expected,
    actual,
    pageErrors,
    screenshots: ["layout-360.png", "layout-1280.png"],
  });
  console.log("R56-T042 passed");
} finally {
  await browser?.close();
  await server.stop();
}
