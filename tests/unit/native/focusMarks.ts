/**
 * Readers for the native focus-mark tests: the outline and the clip that the
 * views of a rendered control draw, and the platform of the stand-ins.
 */
import type { TestInstance } from "test-renderer";

import { Platform, StyleSheet } from "./reactNative";

/** The glow color of the default theme: `primary` #4f7864 at 0.35. */
export const GLOW = "rgba(79, 120, 100, 0.35)";

/** A native focus or blur event, as React Native gives it to a handler. */
export const FOCUS_EVENT = { nativeEvent: {} };

export type Style = Record<string, unknown>;

/** The style of a view, merged into one object. */
export function styleOf(view: TestInstance): Style {
  return StyleSheet.flatten(view.props.style) ?? {};
}

const OUTLINE_PROPS = [
  "outlineColor",
  "outlineOffset",
  "outlineStyle",
  "outlineWidth",
];

/** The outline props that a view's style sets. */
export function outlineOf(view: TestInstance): Style {
  const style = styleOf(view);
  return Object.fromEntries(
    OUTLINE_PROPS.filter((prop) => prop in style).map((prop) => [
      prop,
      style[prop],
    ]),
  );
}

/** The views under `root` whose style sets an outline. */
export function outlinedViews(root: TestInstance): TestInstance[] {
  return root.queryAll((node) => "outlineWidth" in styleOf(node));
}

/**
 * Runs the rest of the test on Android. Android sends focus events from every
 * focusable view, and iOS only from text inputs, so a test that focuses a
 * button or a plain view runs on Android. {@link resetPlatform} sets iOS again.
 */
export function onAndroid(): void {
  Platform.OS = "android";
}

/** Sets the platform of the stand-ins back to iOS. */
export function resetPlatform(): void {
  Platform.OS = "ios";
}
