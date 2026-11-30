import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { saveEvidence } from "./evidence.mjs";
import { startServer } from "./server.mjs";

const server = await startServer();
let browser;
const origin = new URL(server.url).origin;
const pageErrors = [];
const externalRequests = [];
const failedRequests = [];
const snapshots = [];
const imageResponses = [];
const fontResponses = [];
const imagePath = new URL("../../learn/writing-modes/big-star.png", import.meta.url);
const fontPath = new URL("../../web-fonts/VeraSeBd.ttf", import.meta.url);
const imageSha256 = createHash("sha256").update(await readFile(imagePath)).digest("hex");
const fontSha256 = createHash("sha256").update(await readFile(fontPath)).digest("hex");
const expected = {
  viewport: "1280x800",
  imageSha256: "e9dfd4d42a8631a10454b25fd1204cdc5cd54c8089d553d358b1c65bdf0a6723",
  fontSha256: "e7fa4998a08a6f709ea4818b651e828839f1cb15f0f1c5172e2b1c862aa59b37",
  imageAlt: "star",
  previewImageSize: { width: 60, height: 57 },
  reset: "restore original HTML and CSS values",
};
const screenshotDir = new URL("../../work/R56-T045/", import.meta.url);
await mkdir(fileURLToPath(screenshotDir), { recursive: true });

try {
  assert.equal(imageSha256, expected.imageSha256, "the local image fixture must remain unchanged");
  assert.equal(fontSha256, expected.fontSha256, "the local font fixture must remain unchanged");
  browser = await chromium.launch({ channel: "chrome", headless: true });

  for (let run = 1; run <= 2; run += 1) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
      locale: "en-US",
      timezoneId: "UTC",
      colorScheme: "light",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });

    try {
      await context.route("**/*", async (route) => {
        const requestedUrl = route.request().url();
        if (new URL(requestedUrl).origin === origin) {
          await route.continue();
        } else {
          externalRequests.push(requestedUrl);
          await route.abort();
        }
      });
      const page = await context.newPage();
      page.on("pageerror", (error) => pageErrors.push(error.message));
      page.on("requestfailed", (request) => failedRequests.push(request.url()));
      page.on("response", (response) => {
        if (response.url().endsWith("/big-star.png")) imageResponses.push(response.status());
        if (response.url().endsWith("/VeraSeBd.ttf")) fontResponses.push(response.status());
      });

      await page.goto(`${server.url}/learn/writing-modes/float.html`, {
        waitUntil: "load",
      });
      const originalHTML = await page.locator("textarea.playable-html").inputValue();
      const originalCSS = await page.locator("textarea.playable-css").inputValue();
      await page.addStyleTag({
        content: `
          @font-face {
            font-family: "Course Fixture";
            src: url("${server.url}/web-fonts/VeraSeBd.ttf") format("truetype");
            font-weight: 400;
            font-style: normal;
          }
          body { font-family: "Course Fixture", serif !important; }
        `,
      });
      await page.evaluate(() => document.fonts.load('16px "Course Fixture"'));
      await page.evaluate(() => document.fonts.ready);
      await page.locator(".preview img").evaluate((image) => image.decode());

      await page.locator("textarea.playable-css").fill(".box { inline-size: 300px; }");
      await page.locator("textarea.playable-html").fill('<div class="wrapper"><p>Reset fixture</p></div>');
      await page.locator("#reset").click();
      assert.equal(await page.locator("textarea.playable-html").inputValue(), originalHTML);
      assert.equal(await page.locator("textarea.playable-css").inputValue(), originalCSS);
      await page.locator(".preview img").evaluate((image) => image.decode());

      const snapshot = await page.evaluate(() => {
        const image = document.querySelector(".preview img");
        const rect = image.getBoundingClientRect();
        return {
          title: document.title,
          content: document.querySelector(".preview").innerText.trim(),
          imageAlt: image.alt,
          imageComplete: image.complete,
          imageSize: { width: image.naturalWidth, height: image.naturalHeight },
          imageBox: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
          bodyFont: getComputedStyle(document.body).fontFamily,
          fontLoaded: document.fonts.check('16px "Course Fixture"'),
          resetValue: document.querySelector("#reset").value,
          viewport: { width: innerWidth, height: innerHeight },
          documentWidth: document.documentElement.scrollWidth,
        };
      });

      assert.equal(snapshot.imageAlt, expected.imageAlt);
      assert.equal(snapshot.imageComplete, true);
      assert.deepEqual(snapshot.imageSize, expected.previewImageSize);
      assert.equal(snapshot.bodyFont, '"Course Fixture", serif');
      assert.equal(snapshot.fontLoaded, true);
      assert.equal(snapshot.resetValue, "Reset");
      assert.deepEqual(snapshot.viewport, { width: 1280, height: 800 });
      assert.ok(snapshot.documentWidth <= snapshot.viewport.width);
      assert.ok(imageResponses.includes(200));
      assert.ok(fontResponses.includes(200));
      assert.deepEqual(failedRequests, [], "local fixture requests should succeed");
      assert.deepEqual(pageErrors, [], "page should not raise uncaught errors");
      assert.deepEqual(externalRequests, [], "the deterministic check must not depend on external requests");

      await page.screenshot({ path: fileURLToPath(new URL(`context-${run}.png`, screenshotDir)) });
      snapshots.push(snapshot);
    } finally {
      await context.close();
    }
  }

  assert.deepEqual(snapshots[1], snapshots[0], "fresh contexts should render the same asserted DOM and layout");
  await saveEvidence("R56-T045", browser, {
    inputs: {
      viewport: expected.viewport,
      deviceScaleFactor: 1,
      locale: "en-US",
      timezone: "UTC",
      colorScheme: "light",
      reducedMotion: "reduce",
      fixtures: { imageSha256, fontSha256 },
      contexts: 2,
    },
    expected,
    actual: { snapshots, imageResponses, fontResponses, externalRequests, failedRequests, pageErrors },
    screenshots: ["context-1.png", "context-2.png"],
  });
  console.log("R56-T045 passed");
} finally {
  await browser?.close();
  await server.stop();
}
