# R56-T041 evidence

Baseline: `shapes/overview/box.html` exposes two editable textareas and a native Reset button. Tab reaches all three controls, and Enter or Space activates the button. The two textareas had no accessible names, so screen-reader users could not distinguish the HTML editor from the CSS editor.

Change: add accessible names to both editors without changing the demo or its native keyboard behavior.

Input: open the page at 1280×800, traverse CSS editor → HTML editor → Reset with Tab, change both examples, then activate Reset with Space.

Expected: each control is reached in DOM order with visible keyboard focus; Reset restores both original values and the rendered preview; no uncaught page error occurs.

Actual: see `results.json` after running `node tests/course/r56-t041.mjs`.
