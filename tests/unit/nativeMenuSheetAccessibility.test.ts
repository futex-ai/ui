/**
 * The native menu sheets as VoiceOver reaches them: `InlineMenu`,
 * `ResponsiveMenu`, and `ResponsivePopover`, each of which opens a `Sheet`.
 * They render their native builds over the stand-ins in `./native/`.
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
