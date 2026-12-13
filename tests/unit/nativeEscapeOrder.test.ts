/**
 * Which native overlay the VoiceOver escape gesture closes when more than one
 * is open: combobox results inside `Sheet` and the centred `WebModalFrame`,
 * and a dialog inside a sheet. They render their native builds over the
 * stand-ins in `./native/`.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement, createRef } from "react";
import type { ReactElement, ReactNode } from "react";
import type { TestInstance } from "test-renderer";

import type { View } from "../../src/primitives/reactNative";

import { escapeFrom } from "./native/nativeGestures";
import {
  cleanupNative,
  elementNamed,
  fire,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";
import { Pressable, Text } from "./native/reactNative";

resolveNativeStandIns();
const { Sheet } = await import("../../src/sheet/Sheet");
const { WebModalFrame } = await import("../../src/modal/WebModalFrame");
const { ComboboxMultiSelect, ComboboxPopover } =
  await import("../../src/dropdown");

afterEach(cleanupNative);

const noop = () => undefined;

function closeCounter() {
  const counter = { closes: 0, onClose: () => (counter.closes += 1) };
  return counter;
}

function save() {
  return createElement(Pressable, {
    accessibilityLabel: "Save",
    accessibilityRole: "button",
    key: "save",
    onPress: noop,
  });
}

function picker(name: string, option: string) {
  return createElement(ComboboxMultiSelect, {
    key: name,
    label: name,
    onChange: noop,
    options: [{ label: option, value: option }],
    placeholder: `Search ${name}`,
    values: [],
  });
}

const frames: {
  frame: string;
  render: (children: ReactNode, onClose: () => void) => ReactElement;
}[] = [
  {
    frame: "sheet",
    render: (children, onClose) =>
      createElement(Sheet, { children, label: "Form", onClose, open: true }),
  },
  {
    frame: "centred dialog",
    render: (children, onClose) =>
      createElement(WebModalFrame, { children, onClose, title: "Form" }),
  },
];

function shows(root: TestInstance, name: string): boolean {
  return (
    root.queryAll((node) => node.props.accessibilityLabel === name).length > 0
  );
}

for (const { frame, render } of frames) {
  test(`in a native ${frame}, the gesture closes the list that holds VoiceOver, else the newest list, then the ${frame}`, async () => {
    const counter = closeCounter();
    const { container } = await renderNative(
      render(
        [picker("owners", "Alpha"), picker("tags", "Red"), save()],
        counter.onClose,
      ),
    );
    const open = (name: string) =>
      fire(elementNamed(container, `Search ${name}`).props.onFocus);
    await open("owners");
    await open("tags");
    const saveButton = elementNamed(container, "Save");

    assert.equal(await escapeFrom(saveButton), true);
    assert.deepEqual(
      [shows(container, "Alpha"), shows(container, "Red")],
      [true, false],
    );

    await open("tags");
    assert.equal(
      await escapeFrom(elementNamed(container, "Search owners")),
      true,
    );
    assert.deepEqual(
      [shows(container, "Alpha"), shows(container, "Red")],
      [false, true],
    );
    assert.equal(counter.closes, 0);

    assert.equal(await escapeFrom(saveButton), true);
    assert.equal(shows(container, "Red"), false);
    assert.equal(counter.closes, 0);
    assert.equal(await escapeFrom(saveButton), true);
    assert.equal(counter.closes, 1);
  });

  test(`a list that opens in the same update as its native ${frame} closes before the ${frame}`, async () => {
    const frameClose = closeCounter();
    const listClose = closeCounter();
    const list = createElement(ComboboxPopover, {
      anchorRef: createRef<View>(),
      children: () => createElement(Text, null, "Results"),
      key: "results",
      onClose: listClose.onClose,
      open: true,
    });
    const { container } = await renderNative(
      render([list, save()], frameClose.onClose),
    );

    assert.equal(await escapeFrom(elementNamed(container, "Save")), true);
    assert.deepEqual([listClose.closes, frameClose.closes], [1, 0]);
  });
}

test("a dialog that opens in the same update as its native sheet closes before the sheet", async () => {
  const sheetClose = closeCounter();
  const dialogClose = closeCounter();
  const discard = createElement(WebModalFrame, {
    children: createElement(Text, null, "Discard your changes?"),
    key: "discard",
    onClose: dialogClose.onClose,
    title: "Discard",
  });
  const { container } = await renderNative(
    createElement(Sheet, {
      children: [discard, save()],
      label: "Form",
      onClose: sheetClose.onClose,
      open: true,
    }),
  );

  assert.equal(
    await escapeFrom(elementNamed(container, "Discard your changes?")),
    true,
  );
  assert.deepEqual([dialogClose.closes, sheetClose.closes], [1, 0]);
});
