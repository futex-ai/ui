/**
 * The native dialog frames as VoiceOver reaches them: `Sheet` and the two
 * placements of `WebModalFrame`. They render their native builds over the
 * stand-ins in `./native/`.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement } from "react";
import type { ReactElement } from "react";
import type { TestInstance } from "test-renderer";

import { sheetCloseRequests } from "./native/gorhomBottomSheet";
import {
  accessibilityItems,
  cleanupNative,
  elementNamed,
  escapeFrom,
  escapeHandlerFor,
  fire,
  openModal,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";
import { Pressable, Text } from "./native/reactNative";

resolveNativeStandIns();
const { Sheet } = await import("../../src/sheet/Sheet");
const { WebModalFrame } = await import("../../src/modal/WebModalFrame");
const { ComboboxMultiSelect } =
  await import("../../src/dropdown/ComboboxMultiSelect");

afterEach(cleanupNative);

const noop = () => undefined;

/** A close counter for the caller's `onClose`. */
function closeCounter() {
  const counter = { closes: 0, onClose: () => (counter.closes += 1) };
  return counter;
}

function button(name: string) {
  return createElement(Pressable, {
    accessibilityLabel: name,
    accessibilityRole: "button",
    key: name,
    onPress: noop,
  });
}

function settingsSheet(onClose: () => void) {
  return createElement(Sheet, {
    children: [
      createElement(Text, { key: "scheme" }, "VAT scheme"),
      button("Done"),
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
  ]);
});

test("the escape gesture and a screen-reader tap on Close animate a native sheet closed", async () => {
  const counter = closeCounter();
  const { container } = await renderNative(settingsSheet(counter.onClose));
  const backdrop = elementNamed(openModal(container), "Close");
  const done = elementNamed(container, "Done");

  // Fabric keeps the view that takes the gesture, so iOS can offer it.
  assert.equal(escapeHandlerFor(done)?.props.collapsable, false);
  assert.equal(await escapeFrom(done), true);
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
  const open = closeCounter();
  const sheet = await renderNative(
    inviteDialog({ placement: "bottom-sheet" }, open.onClose),
  );
  assert.deepEqual(accessibilityItems(openModal(sheet.container)), [
    { name: "Close the invite", role: "button" },
    { name: "Invite teammate", role: "header" },
    { name: "Close Invite teammate", role: "button" },
    { name: "Ask them to join." },
  ]);
  const body = elementNamed(sheet.container, "Ask them to join.");
  assert.equal(await escapeFrom(body), true);
  assert.deepEqual(sheetCloseRequests, ["close"]);
  assert.equal(open.closes, 1);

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
  ]);
  // The held sheet takes the gesture and stays open.
  assert.equal(await escapeFrom(body), true);
  assert.deepEqual(sheetCloseRequests, ["close"]);
  assert.equal(held.closes, 0);
});

test("the escape gesture closes a native centred dialog unless its close is held", async () => {
  const open = closeCounter();
  const dialog = await renderNative(
    inviteDialog({ placement: "center" }, open.onClose),
  );
  const body = elementNamed(dialog.container, "Ask them to join.");
  assert.equal(escapeHandlerFor(body)?.props.collapsable, false);
  assert.equal(await escapeFrom(body), true);
  assert.equal(open.closes, 1);

  const held = closeCounter();
  await dialog.rerender(
    inviteDialog({ closeDisabled: true, placement: "center" }, held.onClose),
  );
  assert.equal(await escapeFrom(body), true);
  assert.equal(held.closes, 0);
});

/** A form with a chip multi-select and a Save button after it. */
function ownersForm() {
  return [
    createElement(ComboboxMultiSelect, {
      key: "owners",
      label: "Owners",
      onChange: noop,
      options: [
        { label: "Alpha", value: "a" },
        { label: "Gamma", value: "c" },
      ],
      values: [],
    }),
    button("Save"),
  ];
}

const frames: {
  frame: string;
  render: (onClose: () => void) => ReactElement;
}[] = [
  {
    frame: "sheet",
    render: (onClose) =>
      createElement(Sheet, {
        children: ownersForm(),
        label: "Owners",
        onClose,
        open: true,
      }),
  },
  {
    frame: "centred dialog",
    render: (onClose) =>
      createElement(WebModalFrame, {
        children: ownersForm(),
        onClose,
        title: "Owners",
      }),
  },
];

function showsResult(root: TestInstance, name: string): boolean {
  return (
    root.queryAll((node) => node.props.accessibilityLabel === name).length > 0
  );
}

for (const { frame, render } of frames) {
  test(`the escape gesture in a native ${frame} closes open results first, wherever VoiceOver is`, async () => {
    const counter = closeCounter();
    const { container } = await renderNative(render(counter.onClose));
    await fire(elementNamed(container, "Search to add...").props.onFocus);
    assert.equal(showsResult(container, "Gamma"), true);
    const save = elementNamed(container, "Save");

    assert.equal(await escapeFrom(save), true);
    assert.equal(showsResult(container, "Gamma"), false);
    assert.equal(counter.closes, 0);

    assert.equal(await escapeFrom(save), true);
    assert.equal(counter.closes, 1);
  });
}
