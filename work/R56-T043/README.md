# R56-T043 evidence

Baseline: `learn/backgrounds-borders/size.html` uses `balloons.jpg` as a CSS background on an otherwise empty box. If the request fails, CSS backgrounds have no alternative text and the box appears blank.

Change: give the box a pale-blue background color that remains visible when the decorative image is unavailable, and explain the fallback in readable text without changing the background-size editor or inventing an API.

Inputs: fresh 1280×800 Chromium context; the test first aborts only the local `balloons.jpg` request, then removes the route and reloads the page.

Expected: the fallback explanation and color remain visible when the image is missing; the same page recovers when the local asset returns HTTP 200; no uncaught page errors occur.

Actual results and runtime versions are written to `results.json` after running `node tests/course/r56-t043.mjs`.
