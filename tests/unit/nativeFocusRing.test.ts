/**
 * The native focus mark of `useFocusRing`. Native has no CSS to paint the web
 * glow, so while the ring is on and a control has focus, the hook puts a React
 * Native outline in the `focusRingVariables` that the control spreads on its
 * painted host. The controls render their native builds over the stand-ins in
 * `./native/`. A host that clips its content keeps the outline on another
 * view, because on iOS an outline on a view that clips makes React Native move
 * the view's children, and the focused field then loses its keyboard.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement } from "react";
import type { TestInstance } from "test-renderer";

import {
  cleanupNative,
  elementNamed,
  fire,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";

resolveNativeStandIns();
const { Button } = await import("../../src/button/Button");
const { ComboboxMultiSelect } =
  await import("../../src/dropdown/ComboboxMultiSelect");
const { focusRingStyleFor, useFocusRing } = await import("../../src/focusRing");
const { InputFrame } = await import("../../src/input/InputFrame");
const { RichTextEditor } = await import("../../src/rich-text/RichTextEditor");
const { SharedUiThemeProvider } = await import("../../src/theme");

afterEach(cleanupNative);

/** The glow color of the default theme: `primary` #4f7864 at 0.35. */
const GLOW = "rgba(79, 120, 100, 0.35)";

/** A stronger outline color that a dark theme can set as `focusOutline`. */
const THEME_OUTLINE = "rgba(198, 243, 94, 0.5)";

type Style = Record<string, unknown>;

/** Merges a style value into one object, as `StyleSheet.flatten` does. */
function flatten(style: unknown): Style {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flatten));
  }
  return typeof style === "object" && style !== null ? { ...style } : {};
}

const OUTLINE_PROPS = [
  "outlineColor",
  "outlineOffset",
  "outlineStyle",
  "outlineWidth",
];

/** The outline props that a host's style sets. */
function outlineOf(host: TestInstance): Style {
  const style = flatten(host.props.style);
  return Object.fromEntries(
    OUTLINE_PROPS.filter((prop) => prop in style).map((prop) => [
      prop,
      style[prop],
    ]),
  );
}

/** A style value that draws something: not unset, zero, or empty. */
function draws(value: unknown): boolean {
  return value !== undefined && value !== 0 && value !== "" && value !== null;
}

/**
 * The styles of the views around a focused field that iOS rebuilds when their
 * mark appears: each view that clips its content and draws an outline or a
 * box shadow. React Native 0.85 then moves the view's children into a new
 * container, and the field leaves its window and loses its keyboard.
 */
function clippedMarksAround(field: TestInstance): Style[] {
  const styles: Style[] = [];
  for (let view = field.parent; view !== null; view = view.parent) {
    const style = flatten(view.props.style);
    const clips = style.overflow !== undefined && style.overflow !== "visible";
    if (clips && (draws(style.outlineWidth) || draws(style.boxShadow))) {
      styles.push(style);
    }
  }
  return styles;
}

/** A native focus or blur event, as React Native gives it to a handler. */
const FOCUS_EVENT = { nativeEvent: {} };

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

test("the theme's focusOutline colors the native outline of a focused button", async () => {
  const { container } = await renderNative(
    createElement(SharedUiThemeProvider, {
      children: createElement(Button, {
        children: "Save",
        onPress: () => undefined,
      }),
      theme: { focusOutline: THEME_OUTLINE },
    }),
  );

  await fire(elementNamed(container, "Save").props.onFocus, FOCUS_EVENT);
  assert.deepEqual(outlineOf(elementNamed(container, "Save")), {
    outlineColor: THEME_OUTLINE,
    outlineOffset: 0,
    outlineStyle: "solid",
    outlineWidth: 4,
  });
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

test("a control's own color wins over the theme's focusOutline on native", async () => {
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

test("focusRingStyleFor gives native the outline in its glow color, inside the box for a negative offset", async () => {
  assert.deepEqual(focusRingStyleFor({ offset: -2 }), {
    outlineColor: GLOW,
    outlineOffset: -4,
    outlineStyle: "solid",
    outlineWidth: 4,
  });
});

test("a focused native rich text editor draws the outline around its frame until blur", async () => {
  // The editor applies the hook's `focusRingStyle` to its frame while focus
  // is visible, so that style is the outline on native.
  const { container } = await renderNative(
    createElement(RichTextEditor, {
      label: "Notes",
      onChangeMarkdown: () => undefined,
      value: "Hello",
    }),
  );
  const outlined = () =>
    container.queryAll((node) => "outlineWidth" in flatten(node.props.style));
  const block = () => {
    const [input] = container.queryAll((node) => node.type === "TextInput");
    assert.ok(input, "the editor rendered its block");
    return input;
  };
  assert.deepEqual(outlined(), [], "no mark before focus");

  await fire(block().props.onFocus, FOCUS_EVENT);
  const views = outlined();
  assert.equal(views.length, 1, "one outlined view after focus");
  const [frame] = views;
  assert.equal(
    frame.queryAll((node) => node.type === "TextInput").length,
    1,
    "the outlined view frames the block",
  );
  assert.deepEqual(outlineOf(frame), {
    outlineColor: GLOW,
    outlineOffset: 0,
    outlineStyle: "solid",
    outlineWidth: 4,
  });
  assert.deepEqual(clippedMarksAround(block()), [], "the frame does not clip");

  await fire(block().props.onBlur, FOCUS_EVENT);
  assert.deepEqual(outlined(), [], "no mark after blur");
});

test("a focused single-line multi-select draws its outline and its invalid ring on a view that does not clip", async () => {
  // The single-line box clips its chips; its outline and its invalid ring
  // must not sit on that clipping view.
  const { container } = await renderNative(
    createElement(ComboboxMultiSelect, {
      accessibilityLabel: "Owners",
      error: "Choose an owner.",
      onChange: () => undefined,
      options: [{ label: "Alpha", value: "a" }],
      singleLine: true,
      values: ["a"],
    }),
  );

  const field = () => elementNamed(container, "Owners");
  await fire(field().props.onFocus, FOCUS_EVENT);
  const [box] = container.queryAll(
    (node) => "outlineWidth" in flatten(node.props.style),
  );
  assert.ok(box, "the box shows the outline");
  assert.equal(outlineOf(box).outlineWidth, 4);
  assert.notEqual(
    flatten(box.props.style).boxShadow,
    undefined,
    "the box shows the invalid ring",
  );
  assert.deepEqual(clippedMarksAround(field()), []);
});
