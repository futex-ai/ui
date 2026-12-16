/**
 * The inline focus styles: the web glow and the native outline.
 *
 * On web the focus mark is a soft glow, a `box-shadow`. On native (iOS and
 * Android) no CSS `:focus-visible` rule paints it, so the mark is a React
 * Native `outline` that `useFocusRing` puts in a focused control's style.
 * React Native draws an outline on iOS and on every Android version that it
 * supports, while an outer `boxShadow` needs Android 9 (API 28) and an inset
 * one Android 10 (API 29).
 */
import { Platform, type ViewStyle } from "./primitives/reactNative";

import {
  DEFAULT_FOCUS_RING_COLOR,
  DEFAULT_FOCUS_RING_WIDTH,
  focusRingColorFor,
} from "./focusRingCss";
import type { FocusRingOptions, FocusRingVariables } from "./focusRing";

/**
 * The native focus mark: a React Native outline of `width` px in `color`,
 * outside the box, or inside it for a negative `offset`, as the inset web glow
 * of a host that an `overflow: hidden` ancestor clips. As on web, only the
 * sign of `offset` counts. An outline takes no layout space, so nothing moves.
 */
export function focusRingOutlineFor(
  color: string,
  width = DEFAULT_FOCUS_RING_WIDTH,
  offset = 2,
): FocusRingVariables {
  return {
    outlineColor: color,
    outlineOffset: offset < 0 ? -width : 0,
    outlineStyle: "solid",
    outlineWidth: width,
  };
}

/** The resolved colors and the geometry of one focus mark. */
type FocusMarkInput = {
  /** The web glow color, its alpha already applied. */
  glowColor: string;
  /** The native outline color. */
  outlineColor: string;
  width?: number;
  offset?: number;
};

/**
 * The focus mark of the current platform as an inline style: the native
 * outline in `outlineColor`, or the web glow in `glowColor`. Both
 * `focusRingStyleFor` and the `focusRingStyle` of `useFocusRing` build their
 * style here, so the platform choice lives in one place.
 */
export function focusMarkStyleFor({
  glowColor,
  outlineColor,
  width = DEFAULT_FOCUS_RING_WIDTH,
  offset = 2,
}: FocusMarkInput): FocusRingVariables {
  if (Platform.OS !== "web") {
    return focusRingOutlineFor(outlineColor, width, offset);
  }

  const inset = offset < 0 ? "inset " : "";

  return {
    // Suppress the browser's default focus outline so the glow stands alone.
    outlineStyle: "none",
    boxShadow: `${inset}0 0 0 ${width}px ${glowColor}`,
  } as unknown as FocusRingVariables;
}

/**
 * Builds the focus mark as an inline style, for a caller that applies it while
 * its control has focus.
 *
 * On web it is a soft glow: a translucent `box-shadow` halo in the ring color,
 * instead of a hard outline. Every control — bordered or not — gets a single,
 * calm focus glow (WCAG 2.1 Focus Visible, 2.4.7, AA) rather than a heavy line
 * floating outside the box. The glow is painted outside the layout box, so it
 * adds no layout shift, and it deliberately does NOT recolor the resting
 * border.
 *
 * On native it is the outline of {@link focusRingOutlineFor} in the same
 * color. This function reads no theme, so a theme's `focusOutline` does not
 * reach it; the `focusRingStyle` of `useFocusRing` uses that key.
 *
 * Clipping: controls nested in an `overflow: hidden` ancestor would clip an
 * outset halo, so they pass a negative `offset` to draw the glow `inset`.
 *
 * This is the explicit inline-style escape hatch for caller-owned local style
 * sheets. Library controls use `useFocusRing`; its CSS marker is the canonical
 * web path and therefore also works before hydration.
 */
export function focusRingStyleFor(options: FocusRingOptions): ViewStyle {
  const { color = DEFAULT_FOCUS_RING_COLOR, width, offset, alpha } = options;
  const glowColor = focusRingColorFor(color, alpha);
  return focusMarkStyleFor({
    glowColor,
    outlineColor: glowColor,
    width,
    offset,
  });
}
