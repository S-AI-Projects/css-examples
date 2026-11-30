# Writing modes example checks

From the repository root, install the locked test dependency with `npm ci`, then run `node tests/course/r56-t045.mjs`. The check uses two fresh Chromium contexts at a fixed viewport, blocks non-local requests, and serves pinned local font and image fixtures. It also verifies Reset restores the editor values. Results and screenshots are saved under `work/R56-T045/`.
