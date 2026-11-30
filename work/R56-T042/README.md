# R56-T042 evidence

Baseline: `learn/media-queries/or.html` has two paragraphs and no controls or intentionally scrollable region. Its body uses the browser's normal block flow; the media query changes text color at a 600px minimum width or landscape orientation.

Change: no source change was needed. The page was already usable at both requested widths, so this contribution adds a regression check rather than altering the CSS example.

Inputs: fresh Chromium contexts at 360×800 and 1280×800 with device scale factor 1.

Expected: both paragraphs remain visible in source order, neither the document nor body exceeds the viewport width, there are no controls to clip, the media-query color behavior remains intact, and no uncaught page errors occur.

Actual results and screenshots: `results.json`, `layout-360.png`, and `layout-1280.png` after running `node tests/course/r56-t042.mjs`.
