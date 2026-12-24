/**
 * The backdrops that the native overlays draw: the theme's `scrim` when it is
 * set, and the default color of each overlay when it is not.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement } from "react";
import type { ReactElement } from "react";
import type { TestInstance } from "test-renderer";

import {
  cleanupNative,
  openModal,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";

resolveNativeStandIns();
const { DatePickerOverlay } = await import("../../src/date/DatePickerOverlay");
const { WebModalFrame } = await import("../../src/modal/WebModalFrame");
const { Sheet } = await import("../../src/sheet/Sheet");
const { SharedUiThemeProvider } = await import("../../src/theme");

afterEach(cleanupNative);

const SCRIM = "rgba(17, 17, 19, 0.6)";
const noop = () => undefined;

const overlays: Record<string, () => ReactElement> = {
  calendar: () =>
    createElement(DatePickerOverlay, {
      anchorRef: { current: null },
      onClose: noop,
      onSelect: noop,
      today: "2026-12-24",
      value: "2026-12-24",
    }),
  dialog: () =>
    createElement(WebModalFrame, {
      children: null,
      onClose: noop,
      title: "Invite teammate",
    }),
  sheet: () =>
    createElement(Sheet, {
      children: null,
      label: "Line settings",
      onClose: noop,
      open: true,
    }),
};

type Paint = { backgroundColor?: unknown; opacity?: unknown };

function paintOf(node: TestInstance): Paint {
  return Object.assign({}, ...[node.props.style].flat(Infinity)) as Paint;
}

/** The paint of every view in the open overlay. */
function paints(node: TestInstance): Paint[] {
  return [
    paintOf(node),
    ...node.children.flatMap((child) =>
      typeof child === "string" ? [] : paints(child),
    ),
  ];
}

async function backdropPaint(
  overlay: string,
  scrim: string | undefined,
  color: string | undefined,
) {
  const { container } = await renderNative(
    createElement(SharedUiThemeProvider, {
      children: overlays[overlay](),
      theme: { scrim },
    }),
  );
  return paints(openModal(container)).filter(
    (paint) =>
      paint.backgroundColor === color &&
      (color !== undefined || paint.opacity !== undefined),
  );
}

for (const overlay of Object.keys(overlays)) {
  test(`the native ${overlay} lays the theme's scrim over the page`, async () => {
    const found = await backdropPaint(overlay, SCRIM, SCRIM);
    assert.equal(found.length, 1);
    // The scrim's own alpha is the only opacity.
    assert.ok([undefined, 1].includes(found[0].opacity as undefined | 1));
  });
}

test("a native overlay keeps its default backdrop without a scrim", async () => {
  const dialog = await backdropPaint(
    "dialog",
    undefined,
    "rgba(20, 28, 22, 0.36)",
  );
  assert.equal(dialog.length, 1);
  await cleanupNative();
  const calendar = await backdropPaint(
    "calendar",
    undefined,
    "rgba(20, 24, 20, 0.35)",
  );
  assert.equal(calendar.length, 1);
  await cleanupNative();
  const sheet = await backdropPaint("sheet", undefined, undefined);
  assert.deepEqual(
    sheet.map((paint) => paint.opacity),
    [0.36],
  );
});
