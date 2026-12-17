/**
 * The native `ComboboxMultiSelect` as VoiceOver and a touch reach it. It
 * renders its native build over the stand-ins in `./native/`.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement } from "react";
import type { TestInstance } from "test-renderer";

import { distinctTokenColors } from "./native/distinctTokenTheme";
import { escapeFrom, escapeHandlerFor, tapOn } from "./native/nativeGestures";
import {
  accessibilityItems,
  cleanupNative,
  elementNamed,
  fire,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";
import {
  accessibilityCalls,
  focusedTextInput,
  StyleSheet,
  TextInputHandle,
} from "./native/reactNative";

resolveNativeStandIns();
const { ComboboxMultiSelect } =
  await import("../../src/dropdown/ComboboxMultiSelect");
const { createSharedUiTheme, SharedUiThemeProvider } =
  await import("../../src/theme");

afterEach(cleanupNative);

function owners(onChange: (values: string[]) => void = () => undefined) {
  return createElement(ComboboxMultiSelect, {
    label: "Owners",
    onChange,
    options: [
      { label: "Alpha", value: "a" },
      { label: "Beta", value: "b" },
      { label: "Gamma", value: "c" },
    ],
    values: ["a", "b"],
  });
}

/** The one view that opens the results on a press and that VoiceOver never reaches. */
function hiddenTapTarget(root: TestInstance): TestInstance {
  const targets = root.queryAll(
    (node) =>
      typeof node.props.onPress === "function" &&
      node.props.accessibilityElementsHidden === true,
  );
  assert.equal(targets.length, 1);
  return targets[0];
}

/** Whether the result row of `name` shows. */
function showsResult(root: TestInstance, name: string): boolean {
  return (
    root.queryAll((node) => node.props.accessibilityLabel === name).length > 0
  );
}

test("the native multi-select shows VoiceOver its search field and each Remove button", async () => {
  const { container } = await renderNative(owners());

  assert.deepEqual(accessibilityItems(container), [
    { name: "Owners" },
    { name: "Alpha" },
    { name: "Remove Alpha", role: "button" },
    { name: "Beta" },
    { name: "Remove Beta", role: "button" },
    { name: "Search to add..." },
  ]);
});

test("a tap reaches each Remove button and the field, and a chip's text passes it to the box", async () => {
  const changes: string[][] = [];
  const { container } = await renderNative(
    owners((values) => changes.push(values)),
  );
  const views = new Map([
    [elementNamed(container, "Remove Alpha"), "Remove Alpha"],
    [elementNamed(container, "Search to add..."), "the search field"],
    [hiddenTapTarget(container), "the box's tap target"],
  ]);
  /** The view that takes a tap in the middle of the element named `name`. */
  const landing = (name: string) => {
    const view = tapOn(container, elementNamed(container, name));
    return view === null ? "nothing" : (views.get(view) ?? "another view");
  };

  assert.equal(landing("Remove Alpha"), "Remove Alpha");
  assert.equal(landing("Search to add..."), "the search field");
  assert.equal(landing("Alpha"), "the box's tap target");
  await fire(elementNamed(container, "Remove Alpha").props.onPress);
  assert.deepEqual(changes, [["b"]]);
});

test("a press on the box focuses the search field; the escape gesture closes the results and returns VoiceOver there", async () => {
  const { container } = await renderNative(owners());
  const field = elementNamed(container, "Search to add...");
  // While the results are closed, the gesture passes on to the form.
  assert.equal(await escapeFrom(field), false);

  // The box's own tap target is no item on either platform: hidden on iOS,
  // and neither focusable nor important on Android.
  const target = hiddenTapTarget(container);
  assert.equal(target.props.importantForAccessibility, "no-hide-descendants");
  assert.equal(target.props.focusable, false);
  await fire(target.props.onPress);
  assert.equal(focusedTextInput()?.props.placeholder, "Search to add...");
  assert.equal(showsResult(container, "Gamma"), true);

  // Fabric keeps each view that takes the gesture, so iOS can offer it.
  const row = elementNamed(container, "Gamma");
  assert.equal(escapeHandlerFor(row)?.props.collapsable, false);
  assert.equal(escapeHandlerFor(field)?.props.collapsable, false);
  assert.equal(await escapeFrom(row), true);
  assert.equal(showsResult(container, "Gamma"), false);
  assert.deepEqual(
    accessibilityCalls.map((call) =>
      call.kind === "event" && call.target instanceof TextInputHandle
        ? { event: call.eventType, field: call.target.props.placeholder }
        : call,
    ),
    [{ event: "focus", field: "Search to add..." }],
  );
});

test("after the escape gesture, typing, a press on the field, or a press on the box opens the results again", async () => {
  const { container } = await renderNative(owners());
  const field = elementNamed(container, "Search to add...");
  await fire(hiddenTapTarget(container).props.onPress);
  // The field keeps its focus through each close.
  const close = () => escapeFrom(elementNamed(container, "Gamma"));

  assert.equal(await close(), true);
  await fire(field.props.onChangeText, "Gam");
  assert.equal(showsResult(container, "Gamma"), true);

  assert.equal(await close(), true);
  await fire(elementNamed(container, "Search to add...").props.onPress);
  assert.equal(showsResult(container, "Gamma"), true);

  assert.equal(await close(), true);
  await fire(hiddenTapTarget(container).props.onPress);
  assert.equal(showsResult(container, "Gamma"), true);
  assert.equal(focusedTextInput()?.props.placeholder, "Search to add...");
});

/** The fill of the option mark in the result row of `name`, and its letter color. */
function markOf(root: TestInstance, name: string) {
  const letter = elementNamed(root, name).queryAll(
    (node) => node.type === "Text" && node.children.join("") === name[0],
  );
  assert.equal(letter.length, 1, `one mark letter in the row of ${name}`);
  const mark = letter[0].parent;
  assert.ok(mark, `the mark of ${name}`);
  return {
    fill: StyleSheet.flatten(mark.props.style).backgroundColor,
    letter: StyleSheet.flatten(letter[0].props.style).color,
  };
}

test("the active row of the solid highlight inverts its option mark, so the mark stays visible on the fill", async () => {
  // Each token has its own value, so a swap of `onSolid` for another token
  // fails, as it would not with a shipped preset.
  const theme = createSharedUiTheme({ colors: distinctTokenColors });
  const { colors } = theme;
  const { container } = await renderNative(
    createElement(SharedUiThemeProvider, {
      children: createElement(ComboboxMultiSelect, {
        label: "Project access",
        onChange: () => undefined,
        options: [
          { label: "Alpha", value: "a" },
          { color: "#8a3b12", label: "Beta", value: "b" },
        ],
        values: [],
      }),
      theme,
    }),
  );
  await fire(hiddenTapTarget(container).props.onPress);

  // The results open with the first row active.
  assert.deepEqual(markOf(container, "Alpha"), {
    fill: colors.onSolid,
    letter: colors.primaryDeep,
  });
  assert.deepEqual(markOf(container, "Beta"), {
    fill: "#8a3b12",
    letter: colors.onSolid,
  });

  await fire(elementNamed(container, "Beta").props.onHoverIn);
  assert.deepEqual(markOf(container, "Alpha"), {
    fill: colors.primary,
    letter: colors.onSolid,
  });
  assert.deepEqual(markOf(container, "Beta"), {
    fill: colors.onSolid,
    letter: "#8a3b12",
  });
});
