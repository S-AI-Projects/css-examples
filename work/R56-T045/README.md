# R56-T045 evidence

Baseline: `learn/writing-modes/float.html` is a static CSS float example with a local `big-star.png`, local shared stylesheet/script, and a native Reset control. It has no public API, clock, or random input. The source does not request a remote font.

Change: no source change was needed. The regression fixes viewport, locale, time zone, color scheme, reduced-motion preference, and local image/font fixtures; it blocks any non-local request and compares the same rendered DOM and layout from two fresh contexts. It also verifies Reset restores both source editors.

Inputs: two fresh Chromium contexts at 1280×800, device scale factor 1, `en-US`, UTC, light color scheme, and reduced motion. The image and test-only font fixture SHA-256 hashes are pinned in the test.

Expected: both contexts have identical asserted DOM and geometry; local fixtures load with HTTP 200; Reset restores both textareas; there are no failed local requests, external requests, or uncaught page errors.

Actual results and runtime versions are in `results.json`; screenshots are `context-1.png` and `context-2.png` after running `node tests/course/r56-t045.mjs`.
