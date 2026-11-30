import assert from "node:assert/strict";
import { chromium } from "playwright";
import { saveEvidence } from "./evidence.mjs";
import { startServer } from "./server.mjs";

const server = await startServer();
let browser;
let context;
const pageErrors = [];
const failedRequests = [];
const imageResponses = [];
const expected = {
  fallbackColor: "rgb(231, 243, 255)",
  readableFallback: "The balloon image is decorative. If it cannot load, the light blue box remains as a fallback.",
  restoredAssetStatus: 200,
};

try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => failedRequests.push(request.url()));
  page.on("response", (response) => {
    if (response.url().endsWith("/balloons.jpg")) imageResponses.push(response.status());
  });

  await page.route("**/balloons.jpg", (route) => route.abort());
  await page.goto(`${server.url}/learn/backgrounds-borders/size.html`, {
    waitUntil: "load",
  });
  const box = page.locator(".preview .box");
  const fallback = page.locator(".image-fallback");
  assert.ok(await fallback.isVisible());
  assert.equal((await fallback.innerText()).trim(), expected.readableFallback);
  assert.equal(await box.evaluate((element) => getComputedStyle(element).backgroundColor), expected.fallbackColor);
  assert.ok(failedRequests.some((url) => url.endsWith("/balloons.jpg")));
  assert.deepEqual(pageErrors, [], "missing decorative background should not raise page errors");

  await page.unroute("**/balloons.jpg");
  await page.reload({ waitUntil: "load" });
  assert.ok(imageResponses.includes(expected.restoredAssetStatus), "restored local image should return HTTP 200");
  assert.notEqual(await box.evaluate((element) => getComputedStyle(element).backgroundImage), "none");
  assert.equal(await box.evaluate((element) => getComputedStyle(element).backgroundColor), expected.fallbackColor);
  assert.deepEqual(pageErrors, [], "restoring the asset should not raise page errors");

  await saveEvidence("R56-T043", browser, {
    inputs: { viewport: "1280x800", fixture: "abort balloons.jpg, then restore the local request" },
    expected,
    actual: {
      failedAssetObserved: true,
      fallbackVisible: true,
      fallbackText: (await fallback.innerText()).trim(),
      fallbackColor: await box.evaluate((element) => getComputedStyle(element).backgroundColor),
      restoredAssetStatus: imageResponses.at(-1),
      pageErrors,
    },
  });
  console.log("R56-T043 passed");
} finally {
  await context?.close();
  await browser?.close();
  await server.stop();
}
