/**
 * The native `ComboboxMultiSelect` as VoiceOver reaches it. It renders its
 * native build over the stand-ins in `./native/`.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { createElement } from "react";
import type { TestInstance } from "test-renderer";

import {
  accessibilityItems,
  elementNamed,
  escapeFrom,
  fire,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";
import {
  accessibilityCalls,
  resetAccessibilityCalls,
  TextInputHandle,
} from "./native/reactNative";

resolveNativeStandIns();
const { ComboboxMultiSelect } =
  await import("../../src/dropdown/ComboboxMultiSelect");

const owners = createElement(ComboboxMultiSelect, {
  label: "Owners",
  onChange: () => undefined,
  options: [
    { label: "Alpha", value: "a" },
    { label: "Beta", value: "b" },
    { label: "Gamma", value: "c" },
  ],
  values: ["a", "b"],
});

/** The views that open the results on a press and that VoiceOver never reaches. */
function hiddenTapTargets(root: TestInstance): TestInstance[] {
  return root.queryAll(
    (node) =>
      typeof node.props.onPress === "function" &&
      node.props.accessibilityElementsHidden === true,
  );
}

test("the native multi-select shows VoiceOver its search field and each Remove button", async () => {
  const { container } = await renderNative(owners);

  assert.deepEqual(accessibilityItems(container), [
    { name: "Owners" },
    { name: "Alpha" },
    { name: "Remove Alpha", role: "button" },
    { name: "Beta" },
    { name: "Remove Beta", role: "button" },
    { name: "Search to add..." },
  ]);
});

test("the escape gesture closes the native results and returns VoiceOver to the search field", async () => {
  resetAccessibilityCalls();
  const { container } = await renderNative(owners);
  const field = elementNamed(container, "Search to add...");
  // While the results are closed, the gesture passes on to the form.
  assert.equal(await escapeFrom(field), false);

  // The box's own tap target, which opens the results, is no item on either
  // platform: hidden on iOS, and neither focusable nor important on Android.
  const targets = hiddenTapTargets(container);
  assert.equal(targets.length, 1);
  assert.equal(
    targets[0].props.importantForAccessibility,
    "no-hide-descendants",
  );
  assert.equal(targets[0].props.focusable, false);
  // A press on a chip's text reaches the tap target behind the chip.
  const chipText = elementNamed(container, "Alpha");
  assert.equal(chipText.props.pointerEvents, "none");
  assert.equal(chipText.parent?.props.pointerEvents, "box-none");
  await fire(targets[0].props.onPress);

  assert.equal(await escapeFrom(elementNamed(container, "Gamma")), true);
  assert.equal(
    container.queryAll((node) => node.props.accessibilityLabel === "Gamma")
      .length,
    0,
  );
  assert.deepEqual(
    accessibilityCalls.map((call) =>
      call.kind === "event" && call.target instanceof TextInputHandle
        ? { event: call.eventType, field: call.target.props.placeholder }
        : call,
    ),
    [{ event: "focus", field: "Search to add..." }],
  );
});
