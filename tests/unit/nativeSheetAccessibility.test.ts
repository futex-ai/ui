/**
 * The native sheet frames as VoiceOver reaches them: `Sheet`, the two
 * placements of `WebModalFrame`, and the menus that open a sheet. They render
 * their native builds over the stand-ins in `./native/`.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { createElement, createRef } from "react";

import {
  resetSheetCloseRequests,
  sheetCloseRequests,
} from "./native/gorhomBottomSheet";
import {
  accessibilityItems,
  elementNamed,
  escapeFrom,
  fire,
  openModal,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";
import { Pressable, Text } from "./native/reactNative";
import type { View } from "../../src/primitives/reactNative";

resolveNativeStandIns();
const { Sheet } = await import("../../src/sheet/Sheet");
const { WebModalFrame } = await import("../../src/modal/WebModalFrame");
const { InlineMenu } = await import("../../src/popover/InlineMenu");
const { ResponsiveMenu } = await import("../../src/popover/ResponsiveMenu");
const { ResponsivePopover } =
  await import("../../src/popover/ResponsivePopover");
const { TouchSurface } = await import("../../src/touchSurface");

const noop = () => undefined;

/** A close counter for the caller's `onClose`. */
function closeCounter() {
  const counter = { closes: 0, onClose: () => (counter.closes += 1) };
  return counter;
}

function settingsSheet(onClose: () => void) {
  return createElement(Sheet, {
    children: [
      createElement(Text, { key: "scheme" }, "VAT scheme"),
      createElement(Pressable, {
        accessibilityLabel: "Done",
        accessibilityRole: "button",
        key: "done",
        onPress: noop,
      }),
    ],
    label: "Line settings",
    onClose,
    open: true,
  });
}

test("a native sheet shows VoiceOver its title, controls, and content one by one", async () => {
  const { container } = await renderNative(settingsSheet(noop));

  assert.deepEqual(accessibilityItems(openModal(container)), [
    { name: "Close", role: "button" },
    { name: "Line settings", role: "header" },
    { name: "Cancel", role: "button" },
    { name: "VAT scheme" },
    { name: "Done", role: "button" },
    { name: "Bottom sheet handle", role: "adjustable" },
  ]);
});

test("the escape gesture and a screen-reader tap on Close animate a native sheet closed", async () => {
  resetSheetCloseRequests();
  const counter = closeCounter();
  const { container } = await renderNative(settingsSheet(counter.onClose));
  const backdrop = elementNamed(openModal(container), "Close");

  assert.equal(await escapeFrom(elementNamed(container, "Done")), true);
  assert.equal(await escapeFrom(backdrop), true);
  // VoiceOver's double tap runs `onAccessibilityTap`. TalkBack's double tap
  // clicks the focusable view, which runs `onPress`.
  await fire(backdrop.props.onAccessibilityTap);
  await fire(backdrop.props.onPress);

  assert.deepEqual(sheetCloseRequests, ["close", "close", "close", "close"]);
  assert.equal(counter.closes, 4);
});

function inviteDialog(
  props: { closeDisabled?: boolean; placement: "bottom-sheet" | "center" },
  onClose: () => void,
) {
  return createElement(
    WebModalFrame,
    {
      ...props,
      backdropLabel: "Close the invite",
      onClose,
      title: "Invite teammate",
    },
    createElement(Text, null, "Ask them to join."),
  );
}

test("a native dialog sheet takes the caller's backdrop name and drops it while the close is held", async () => {
  resetSheetCloseRequests();
  const open = closeCounter();
  const sheet = await renderNative(
    inviteDialog({ placement: "bottom-sheet" }, open.onClose),
  );
  assert.deepEqual(accessibilityItems(openModal(sheet.container)), [
    { name: "Close the invite", role: "button" },
    { name: "Invite teammate", role: "header" },
    { name: "Close Invite teammate", role: "button" },
    { name: "Ask them to join." },
    { name: "Bottom sheet handle", role: "adjustable" },
  ]);
  const body = elementNamed(sheet.container, "Ask them to join.");
  assert.equal(await escapeFrom(body), true);
  assert.deepEqual(sheetCloseRequests, ["close"]);
  assert.equal(open.closes, 1);

  resetSheetCloseRequests();
  const held = closeCounter();
  await sheet.rerender(
    inviteDialog(
      { closeDisabled: true, placement: "bottom-sheet" },
      held.onClose,
    ),
  );
  assert.deepEqual(accessibilityItems(openModal(sheet.container)), [
    { name: "Invite teammate", role: "header" },
    { name: "Close Invite teammate", role: "button" },
    { name: "Ask them to join." },
    { name: "Bottom sheet handle", role: "adjustable" },
  ]);
  assert.equal(await escapeFrom(body), false);
  assert.deepEqual(sheetCloseRequests, []);
  assert.equal(held.closes, 0);
});

test("the escape gesture closes a native centred dialog unless its close is held", async () => {
  const open = closeCounter();
  const dialog = await renderNative(
    inviteDialog({ placement: "center" }, open.onClose),
  );
  const body = elementNamed(dialog.container, "Ask them to join.");
  assert.equal(await escapeFrom(body), true);
  assert.equal(open.closes, 1);

  const held = closeCounter();
  await dialog.rerender(
    inviteDialog({ closeDisabled: true, placement: "center" }, held.onClose),
  );
  assert.equal(await escapeFrom(body), false);
  assert.equal(held.closes, 0);
});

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
      { name: "Bottom sheet handle", role: "adjustable" },
    ]);
  });
}
