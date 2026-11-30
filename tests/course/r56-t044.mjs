import assert from "node:assert/strict";
import { chromium } from "playwright";
import { saveEvidence } from "./evidence.mjs";
import { startServer } from "./server.mjs";

const server = await startServer();
let browser;
let context;
let page;
const pageErrors = [];
const expected = {
  inputUpdateMutations: 2,
  resetUpdateMutations: 2,
  previewContainers: 1,
  previewParagraphsAfterInput: 1,
};

try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(`${server.url}/multicol/basics/column-count.html`, {
    waitUntil: "load",
  });

  const script = await page.locator("body > script").textContent();
  assert.ok(script);
  assert.doesNotMatch(script, /\b(setTimeout|setInterval)\b/);
  const originalHTML = await page.locator("#code").inputValue();
  const originalCSS = await page.locator("textarea.playable-css").inputValue();
  await page.addScriptTag({ content: script });
  await page.addScriptTag({ content: script });
  assert.equal(
    await page.evaluate(() => document.documentElement.dataset.columnCountInitialized),
    "true",
  );

  await page.evaluate(() => {
    window.courseMutations = [];
    window.courseObserver = new MutationObserver((records) => {
      window.courseMutations.push(...records);
    });
    window.courseObserver.observe(document.querySelector("section"), { childList: true });
    window.courseObserver.observe(document.querySelector(".editable"), { childList: true });
  });

  await page.locator("#code").fill('<div class="container"><p>Repeated update fixture</p></div>');
  await page.waitForFunction(() => window.courseMutations.length > 0);
  const inputMutationCount = await page.evaluate(() => window.courseMutations.length);
  assert.equal(inputMutationCount, expected.inputUpdateMutations);
  assert.equal(await page.locator("section .container").count(), expected.previewContainers);
  assert.equal(await page.locator("section p").count(), expected.previewParagraphsAfterInput);
  assert.equal(await page.locator("section p").innerText(), "Repeated update fixture");

  await page.evaluate(() => {
    window.courseMutations.length = 0;
  });
  await page.locator("#reset").click();
  await page.waitForFunction(() => window.courseMutations.length > 0);
  const resetMutationCount = await page.evaluate(() => window.courseMutations.length);
  assert.equal(resetMutationCount, expected.resetUpdateMutations);
  assert.equal(await page.locator("#code").inputValue(), originalHTML);
  assert.equal(await page.locator("textarea.playable-css").inputValue(), originalCSS);
  assert.equal(await page.locator("section .container").count(), expected.previewContainers);
  assert.equal(await page.locator("section p").count(), 3);
  assert.deepEqual(pageErrors, [], "page should not raise uncaught errors");

  await page.evaluate(() => {
    window.courseObserver.disconnect();
    window.courseObserverDisconnected = true;
  });
  await saveEvidence("R56-T044", browser, {
    inputs: { viewport: "1280x800", initialization: "load page, evaluate its initializer twice, edit HTML, then reset" },
    expected,
    actual: {
      initializerEvaluations: 3,
      inputMutationCount,
      resetMutationCount,
      previewContainers: await page.locator("section .container").count(),
      pageErrors,
      testObserverDisconnected: await page.evaluate(() => window.courseObserverDisconnected),
    },
  });
  console.log("R56-T044 passed");
} finally {
  await page?.evaluate(() => window.courseObserver?.disconnect()).catch(() => {});
  await context?.close();
  await browser?.close();
  await server.stop();
}
