import assert from "node:assert/strict";
import { chromium } from "playwright";
import { saveEvidence } from "./evidence.mjs";
import { startServer } from "./server.mjs";

const server = await startServer();
let browser;
let context;
const pageErrors = [];
const expected = {
  tabOrder: ["CSS example code", "HTML example code", "reset"],
  keyboardReset: "restore original editor values and preview",
};

try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(`${server.url}/shapes/overview/box.html`, { waitUntil: "load" });
  const css = page.locator("textarea.playable-css");
  const html = page.locator("#code");
  const reset = page.locator("#reset");
  const originals = {
    css: await css.inputValue(),
    html: await html.inputValue(),
  };

  const reached = [];
  for (const label of expected.tabOrder) {
    await page.keyboard.press("Tab");
    reached.push(
      await page.evaluate(() => {
        const active = document.activeElement;
        return active?.getAttribute("aria-label") ?? active?.id ?? "";
      }),
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.matches(":focus-visible")),
      true,
      "each editor and reset control should show keyboard focus",
    );
    assert.notEqual(
      await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle),
      "none",
      "keyboard focus should have a visible outline",
    );
  }
  assert.deepEqual(reached, expected.tabOrder);

  await css.fill(".shape { width: 36px; height: 36px; background: red; }");
  await html.fill('<div class="box"><p>Keyboard reset fixture</p></div>');
  assert.equal(await page.locator("section .box p").innerText(), "Keyboard reset fixture");
  assert.equal(await page.locator("section .shape").count(), 0);

  await html.focus();
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "reset");
  await page.keyboard.press("Space");
  assert.equal(await css.inputValue(), originals.css);
  assert.equal(await html.inputValue(), originals.html);
  assert.equal(await page.locator("section .shape").count(), 1);
  assert.equal(await page.locator("section .box p").count(), 1);
  assert.deepEqual(pageErrors, [], "page should not raise uncaught errors");

  await saveEvidence("R56-T041", browser, {
    inputs: { viewport: "1280x800", keyboard: "Tab through controls; edit both fields; activate Reset with Space" },
    expected,
    actual: { tabOrder: reached, resetRestoredBothFields: true, previewRestored: true, pageErrors },
  });
  console.log("R56-T041 passed");
} finally {
  await context?.close();
  await browser?.close();
  await server.stop();
}
