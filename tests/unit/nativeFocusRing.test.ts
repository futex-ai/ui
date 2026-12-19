/**
 * The native focus mark of `useFocusRing`. Native has no CSS to paint the web
 * glow, so while the ring is on and a control has focus, the hook puts a React
 * Native outline in the `focusRingVariables` that the control spreads on its
 * painted host. The controls render their native builds over the stand-ins in
 * `./native/`. Android sends focus events from every focusable view, and iOS
 * only from text inputs, so the cases that focus a button or a plain view run
 * on Android. `nativeFocusClip.test.ts` covers the hosts that clip.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement } from "react";

import {
  FOCUS_EVENT,
  GLOW,
  onAndroid,
  outlineOf,
  resetPlatform,
} from "./native/focusMarks";
import {
  cleanupNative,
  elementNamed,
  fire,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";

resolveNativeStandIns();
const { Button } = await import("../../src/button/Button");
const { focusRingStyleFor, useFocusRing } = await import("../../src/focusRing");
const { InputFrame } = await import("../../src/input/InputFrame");
const { SharedUiThemeProvider } = await import("../../src/theme");

afterEach(async () => {
  resetPlatform();
  await cleanupNative();
});

/** A stronger outline color that a dark theme can set as `focusOutline`. */
const THEME_OUTLINE = "rgba(198, 243, 94, 0.5)";

/** An input frame, the focus and blur of its text field, and its frame box. */
async function renderInputFrame(
  props: Partial<Parameters<typeof InputFrame>[0]> = {},
) {
  const { container } = await renderNative(
    createElement(InputFrame, { accessibilityLabel: "Amount", ...props }),
  );
  const field = () => elementNamed(container, "Amount");
  return {
    blur: () => fire(field().props.onBlur, FOCUS_EVENT),
    focus: () => fire(field().props.onFocus, FOCUS_EVENT),
    // The frame is the box that paints the mark; its text field holds focus.
    frame: () => {
      const frame = field().parent;
      assert.ok(frame, "the frame rendered");
      return frame;
    },
  };
}

test("a focused native input frame draws a 4px outline in the glow color until blur", async () => {
  const field = await renderInputFrame();
  assert.deepEqual(outlineOf(field.frame()), {}, "no mark before focus");

  await field.focus();
  assert.deepEqual(outlineOf(field.frame()), {
    outlineColor: GLOW,
    outlineOffset: 0,
    outlineStyle: "solid",
    outlineWidth: 4,
  });

  await field.blur();
  assert.deepEqual(outlineOf(field.frame()), {}, "no mark after blur");
});

test("an inset input frame draws its native outline inside the box", async () => {
  // `focusRingInset` is the frame of a field that an `overflow: hidden`
  // ancestor clips, which would also clip an outline outside the box.
  const field = await renderInputFrame({ focusRingInset: true });

  await field.focus();
  assert.deepEqual(outlineOf(field.frame()), {
    outlineColor: GLOW,
    outlineOffset: -4,
    outlineStyle: "solid",
    outlineWidth: 4,
  });
});

test("a focused native control draws no outline when its focus indicator is not the ring", async () => {
  for (const focusIndicator of ["outline", "none"] as const) {
    const field = await renderInputFrame({ focusIndicator });
    await field.focus();
    assert.deepEqual(outlineOf(field.frame()), {}, focusIndicator);
    await cleanupNative();
  }
});

test("the theme's focusOutline colors the outline of a focused Android button until blur", async () => {
  onAndroid();
  const { container } = await renderNative(
    createElement(SharedUiThemeProvider, {
      children: createElement(Button, {
        children: "Save",
        onPress: () => undefined,
      }),
      theme: { focusOutline: THEME_OUTLINE },
    }),
  );
  const button = () => elementNamed(container, "Save");

  await fire(button().props.onFocus, FOCUS_EVENT);
  assert.deepEqual(outlineOf(button()), {
    outlineColor: THEME_OUTLINE,
    outlineOffset: 0,
    outlineStyle: "solid",
    outlineWidth: 4,
  });

  await fire(button().props.onBlur, FOCUS_EVENT);
  assert.deepEqual(outlineOf(button()), {}, "no mark after blur");
});

/** A custom control whose glow color is its own, as a tinted surface needs. */
function TintedControl() {
  const focus = useFocusRing({ color: "#aabbcc" });
  return createElement("View", {
    accessibilityLabel: "Tinted",
    accessible: true,
    onBlur: focus.onBlur,
    onFocus: focus.onFocus,
    style: focus.focusRingVariables,
  });
}

test("a control's own color wins over the theme's focusOutline on Android", async () => {
  onAndroid();
  const { container } = await renderNative(
    createElement(SharedUiThemeProvider, {
      children: createElement(TintedControl),
      theme: { focusOutline: THEME_OUTLINE },
    }),
  );

  await fire(elementNamed(container, "Tinted").props.onFocus, FOCUS_EVENT);
  assert.deepEqual(outlineOf(elementNamed(container, "Tinted")), {
    outlineColor: "rgba(170, 187, 204, 0.35)",
    outlineOffset: 0,
    outlineStyle: "solid",
    outlineWidth: 4,
  });
});

test("focusRingStyleFor gives Android the outline in its glow color, inside the box for a negative offset", () => {
  onAndroid();
  assert.deepEqual(focusRingStyleFor({ offset: -2 }), {
    outlineColor: GLOW,
    outlineOffset: -4,
    outlineStyle: "solid",
    outlineWidth: 4,
  });
});
