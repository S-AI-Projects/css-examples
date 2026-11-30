import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const playwrightPackage = JSON.parse(
  await readFile(new URL("../../node_modules/playwright/package.json", import.meta.url), "utf8"),
);

export async function saveEvidence(task, browser, result) {
  const output = new URL(`../../work/${task}/results.json`, import.meta.url);
  await mkdir(dirname(fileURLToPath(output)), { recursive: true });
  await writeFile(
    output,
    `${JSON.stringify(
      {
        task,
        result: "passed",
        versions: {
          node: process.version,
          playwright: playwrightPackage.version,
          browser: browser.version(),
        },
        ...result,
      },
      null,
      2,
    )}\n`,
  );
}
