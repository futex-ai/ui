/**
 * The native focus mark of the hosts that clip their content. On iOS, React
 * Native 0.85 moves the children of a view that clips into a new container
 * when the view gets an outline or a box shadow, and a focused field inside
 * then loses its keyboard. So each host draws its marks on a view that does
 * not clip, and a view inside that one clips the content. The controls render
 * their native builds over the stand-ins in `./native/`.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement } from "react";
import type { TestInstance } from "test-renderer";

import {
  FOCUS_EVENT,
  GLOW,
  outlineOf,
  outlinedViews,
  type Style,
  styleOf,
} from "./native/focusMarks";
import {
  cleanupNative,
  elementNamed,
  fire,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";

resolveNativeStandIns();
const { ComboboxMultiSelect } =
  await import("../../src/dropdown/ComboboxMultiSelect");
const { InputFrame } = await import("../../src/input/InputFrame");
const { RichTextEditor } = await import("../../src/rich-text/RichTextEditor");
const { NumberScrubber } =
  await import("../../src/video-editor/NumberScrubber");

afterEach(cleanupNative);

/** The default outline of a focused frame: 4px of the glow, outside the box. */
const FRAME_OUTLINE = {
  outlineColor: GLOW,
  outlineOffset: 0,
  outlineStyle: "solid",
  outlineWidth: 4,
};

/** A style value that draws something: not unset, zero, or empty. */
function draws(value: unknown): boolean {
  return value !== undefined && value !== 0 && value !== "" && value !== null;
}

/**
 * Checks both sides of the split around a focused field. No view around the
 * field clips its content and draws a mark, an outline or a box shadow. And a
 * view between the field and the frame that draws the outline clips the
 * content in the frame's place.
 */
function assertSplit(field: TestInstance, frame: TestInstance): void {
  const clippedMarks: Style[] = [];
  for (let view = field.parent; view !== null; view = view.parent) {
    const style = styleOf(view);
    const clips = style.overflow !== undefined && style.overflow !== "visible";
    if (clips && (draws(style.outlineWidth) || draws(style.boxShadow))) {
      clippedMarks.push(style);
    }
  }
  assert.deepEqual(clippedMarks, [], "no view both clips and draws a mark");

  const clipsInside: unknown[] = [];
  for (let view = field.parent; view && view !== frame; view = view.parent) {
    clipsInside.push(styleOf(view).overflow);
  }
  assert.ok(
    clipsInside.includes("hidden"),
    "a view inside the frame clips the field",
  );
}

test("a focused native rich text editor outlines a frame that does not clip, until blur", async () => {
  // The editor applies the hook's `focusRingStyle` to its frame while focus
  // is visible, so that style is the outline on native.
  const { container } = await renderNative(
    createElement(RichTextEditor, {
      label: "Notes",
      onChangeMarkdown: () => undefined,
      value: "Hello",
    }),
  );
  const block = () => {
    const [input] = container.queryAll((node) => node.type === "TextInput");
    assert.ok(input, "the editor rendered its block");
    return input;
  };
  assert.deepEqual(outlinedViews(container), [], "no mark before focus");

  await fire(block().props.onFocus, FOCUS_EVENT);
  const views = outlinedViews(container);
  assert.equal(views.length, 1, "one outlined view after focus");
  const [frame] = views;
  assert.equal(
    frame.queryAll((node) => node.type === "TextInput").length,
    1,
    "the outlined view frames the block",
  );
  assert.deepEqual(outlineOf(frame), FRAME_OUTLINE);
  assertSplit(block(), frame);

  await fire(block().props.onBlur, FOCUS_EVENT);
  assert.deepEqual(outlinedViews(container), [], "no mark after blur");
});

test("a focused, invalid single-line multi-select draws its outline and its invalid ring on a view that does not clip", async () => {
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
  const [box] = outlinedViews(container);
  assert.ok(box, "the box shows the outline");
  assert.equal(outlineOf(box).outlineWidth, 4);
  // The default theme's rose ring: 2px of `roseSoft`.
  assert.equal(styleOf(box).boxShadow, "0 0 0 2px #f4e3df", "the invalid ring");
  assertSplit(field(), box);
});

test("a focused native input frame whose style clips draws its outline on a view that does not clip", async () => {
  const { container } = await renderNative(
    createElement(InputFrame, {
      accessibilityLabel: "Amount",
      style: { overflow: "hidden" },
    }),
  );
  const field = () => elementNamed(container, "Amount");

  await fire(field().props.onFocus, FOCUS_EVENT);
  const [frame] = outlinedViews(container);
  assert.ok(frame, "the frame shows the outline");
  assert.deepEqual(outlineOf(frame), FRAME_OUTLINE);
  assertSplit(field(), frame);
  // The inner view keeps the row of the frame: the icons and the buttons
  // still sit beside the text field.
  const content = field().parent;
  assert.ok(content, "the field sits in a view");
  assert.equal(styleOf(content).flexDirection, "row");
});

test("a focused native number scrubber whose style clips draws its outline on a view that does not clip", async () => {
  const { container } = await renderNative(
    createElement(NumberScrubber, {
      label: "Opacity",
      onValueChange: () => undefined,
      style: { overflow: "hidden" },
      value: 0.5,
    }),
  );
  const field = () => elementNamed(container, "Opacity");

  await fire(field().props.onFocus, FOCUS_EVENT);
  const [frame] = outlinedViews(container);
  assert.ok(frame, "the field shows the outline");
  assert.deepEqual(outlineOf(frame), FRAME_OUTLINE);
  assertSplit(field(), frame);
});
