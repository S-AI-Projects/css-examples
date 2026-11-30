# R56-T044 evidence

Baseline: the inline initializer in `multicol/basics/column-count.html` registered input and Reset listeners each time it ran. A second evaluation would add duplicate listeners, producing repeated DOM updates from one user action.

Change: guard the initializer with a document-level marker so repeated evaluation does not install duplicate listeners.

Inputs: fresh 1280×800 Chromium context; load the page, evaluate its inline initializer two additional times, edit the HTML example once, and activate Reset once. A test-created mutation observer counts preview/style updates and is disconnected in cleanup.

Expected: each action creates exactly two expected mutations (one for preview HTML and one for editable CSS), the preview has one container, Reset restores the original three paragraphs, no timer is introduced, and no uncaught page error occurs.

Actual results and runtime versions are written to `results.json` after running `node tests/course/r56-t044.mjs`.
