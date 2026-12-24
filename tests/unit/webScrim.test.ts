/** The backdrop that every web dialog, bottom sheet, and menu sheet draws. */
import assert from "node:assert/strict";
import { test } from "node:test";

import { resolveWebFirst } from "./webResolution";

resolveWebFirst();
const { createWebModalFrameStyles } =
  await import("../../src/modal/webModalFrameStyles");
const { createSharedUiTheme, darkSharedUiTheme } =
  await import("../../src/theme");

test("the web backdrop takes the theme's scrim, else its default color", () => {
  const scrim = "rgba(17, 17, 19, 0.6)";
  const styles = createWebModalFrameStyles(
    createSharedUiTheme({ scrim }, darkSharedUiTheme),
  );
  assert.equal(styles.backdrop.backgroundColor, scrim);
  assert.equal(
    createWebModalFrameStyles(darkSharedUiTheme).backdrop.backgroundColor,
    "rgba(20, 28, 22, 0.36)",
  );
});
