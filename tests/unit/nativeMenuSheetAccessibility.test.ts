/**
 * The native sheets that a component opens for its caller, as VoiceOver
 * reaches them: the menu sheets of `InlineMenu`, `ResponsiveMenu`,
 * `ResponsivePopover`, and `ContextMenu`, and the wheel date sheet. They
 * render their native builds over the stand-ins in `./native/`.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement, createRef } from "react";

import type { View } from "../../src/primitives/reactNative";

import {
  accessibilityItems,
  cleanupNative,
  openModal,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";
import { Pressable, Text } from "./native/reactNative";

resolveNativeStandIns();
const { InlineMenu } = await import("../../src/popover/InlineMenu");
const { ResponsiveMenu } = await import("../../src/popover/ResponsiveMenu");
const { ResponsivePopover } =
  await import("../../src/popover/ResponsivePopover");
const { ContextMenu } = await import("../../src/popover/ContextMenu");
const { DatePickerOverlay } = await import("../../src/date/DatePickerOverlay");
const { TouchSurface } = await import("../../src/touchSurface");

afterEach(cleanupNative);

const noop = () => undefined;

const periodRow = {
  id: "month",
  label: "This month",
  onPress: noop,
  type: "item",
} as const;

const menuCases = [
  {
    component: "InlineMenu",
    element: createElement(InlineMenu, {
      backdropLabel: "Close the period menu",
      children: createElement(Text, null, "Trigger"),
      entries: [periodRow],
      label: "Period",
      onClose: noop,
      open: true,
    }),
  },
  {
    component: "ResponsiveMenu",
    element: createElement(ResponsiveMenu, {
      anchorRef: createRef<View>(),
      backdropLabel: "Close the period menu",
      entries: [periodRow],
      label: "Period",
      maxHeight: 320,
      onClose: noop,
      open: true,
    }),
  },
  {
    component: "ResponsiveMenu on a touch surface",
    element: createElement(TouchSurface, {
      children: createElement(ResponsiveMenu, {
        anchorRef: createRef<View>(),
        backdropLabel: "Close the period menu",
        entries: [periodRow],
        label: "Period",
        maxHeight: 320,
        onClose: noop,
        open: true,
      }),
    }),
  },
  {
    component: "ContextMenu",
    element: createElement(ContextMenu, {
      accessibilityLabel: "Period",
      backdropLabel: "Close the period menu",
      entries: [periodRow],
      onClose: noop,
      open: true,
      point: null,
    }),
  },
  {
    component: "ResponsivePopover",
    element: createElement(ResponsivePopover, {
      anchorRef: createRef<View>(),
      backdropLabel: "Close the period menu",
      children: createElement(Pressable, {
        accessibilityLabel: "This month",
        accessibilityRole: "button",
        onPress: noop,
      }),
      label: "Period",
      maxHeight: 320,
      onClose: noop,
      open: true,
    }),
  },
];

for (const { component, element } of menuCases) {
  test(`${component} names the backdrop of its native sheet from the caller`, async () => {
    const { container } = await renderNative(element);

    assert.deepEqual(accessibilityItems(openModal(container)), [
      { name: "Close the period menu", role: "button" },
      { name: "Period", role: "header" },
      { name: "Cancel", role: "button" },
      { name: "This month", role: "button" },
    ]);
  });
}

test("the wheel date sheet names its backdrop after the field", async () => {
  const { container } = await renderNative(
    createElement(DatePickerOverlay, {
      anchorRef: createRef<View>(),
      label: "Due date",
      onClose: noop,
      onSelect: noop,
      today: "2026-12-13",
      value: "2026-12-13",
      variant: "wheel",
    }),
  );

  assert.deepEqual(accessibilityItems(openModal(container))[0], {
    name: "Close Due date",
    role: "button",
  });
});
