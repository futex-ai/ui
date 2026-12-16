import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Platform, TextStyle, ViewStyle } from "./primitives/reactNative";

import { focusRingColorFor, focusRingCssVariablesFor } from "./focusRingCss";
import {
  focusRingDomPropsFor,
  focusRingHostPropsFor,
  type FocusIndicator,
  type FocusRingDomProps,
  type FocusRingHostProps,
  type FocusRingTarget,
} from "./focusRingHost";
import { focusMarkStyleFor } from "./focusRingStyle";
import { useFocusRingStylesheet } from "./focusRingStylesheet";
import {
  webFocusTarget,
  type FocusEventLike,
  type WebFocusTarget,
} from "./focusRingWebTarget";
import { useSharedUiTheme } from "./theme";

export {
  FOCUS_RING_COLOR_VARIABLE,
  FOCUS_RING_WIDTH_VARIABLE,
  focusRingColorFor,
  focusRingCssVariablesFor,
  rgbChannels,
} from "./focusRingCss";
export {
  focusRingDomPropsFor,
  type FocusIndicator,
  type FocusRingDomProps,
  type FocusRingHostProps,
  type FocusRingTarget,
} from "./focusRingHost";
export { focusRingStyleFor } from "./focusRingStyle";

export const hideWebOutline = { outlineStyle: "none" } as unknown as TextStyle;

export const hideWebOutlineView = {
  outlineStyle: "none",
} as unknown as ViewStyle;

/** Pressable style-callback state, widened with the web `hovered` state. */
export type PressableHoverState = { pressed: boolean; hovered?: boolean };

/**
 * The host's focus-ring CSS variables. Typed for both style worlds so the same
 * value slots into a primitive's `style` array and a raw DOM element's `style`.
 */
export type FocusRingVariables = ViewStyle & CSSProperties;

export type FocusRingOptions = {
  /**
   * Glow color. `useFocusRing` defaults to the active theme's `primary`, and
   * `focusRingStyleFor` to `#4f7864`. The default glow is soft: it measures
   * below 3:1 against the standard surfaces. Pass a stronger color where a
   * control needs a 3:1 mark (WCAG 2.1 — 1.4.11 Non-text Contrast, AA), for
   * example on a tinted or primary surface. On native it also colors the focus
   * outline, in place of the theme's `focusOutline`.
   */
  color?: string;
  /**
   * Glow spread radius in px — how far the halo extends, and the width of the
   * native focus outline. Default 4.
   */
  width?: number;
  /**
   * Positive draws the glow *outside* the box (the default). Pass a negative
   * value to draw an *inset* glow when the control lives inside an
   * `overflow: hidden` ancestor (e.g. the segmented pill, the date wheel's
   * snap-scroll column) that would otherwise clip an outset shadow. Only the
   * sign is used — the halo size comes from `width`. Default 2. On native a
   * negative value draws the focus outline inside the box.
   */
  offset?: number;
  /**
   * Glow opacity, 0–1. Lower is softer; raise it for more presence. Default
   * 0.35. It applies only to a `#rgb` or `#rrggbb` color; any other color
   * keeps its own opacity. On native it sets the opacity of the outline color
   * too, unless the theme's `focusOutline` gives that color.
   */
  alpha?: number;
  /**
   * Relationship from the painted box to the real focus target. The default
   * `self` marks one element. `descendant` paints an input frame around a
   * focused child; `parent` paints a child such as a switch track when its
   * parent owns focus.
   */
  target?: FocusRingTarget;
  /**
   * How the control shows keyboard focus: the shared `ring`, the browser's
   * `outline` on the visible box, or no focus styling at all (`none`).
   * Defaults to the theme's `focusIndicator`; callers wire it to their
   * `focusIndicator` prop. With `none` the hook still tracks focus, so gate
   * any focus-only decoration of your own (a border recolor, a highlighted
   * handle) on the returned `indicator` as well as `focused`.
   * `focusRingStyleFor` ignores this option.
   */
  indicator?: FocusIndicator;
};

/** Stable legacy style; hook-driven web painting now lives entirely in CSS. */
const EMPTY_RING_STYLE = Object.freeze({}) as ViewStyle;

/**
 * Stable empty variables returned while the ring is disabled, and on native
 * while the control has no focus.
 */
const EMPTY_RING_VARIABLES = Object.freeze({}) as FocusRingVariables;

/** Stable empty host props returned on native and for a `self` focus target. */
const EMPTY_RING_PROPS = Object.freeze({}) as FocusRingHostProps;

type FocusState = {
  focused: boolean;
  focusVisible: boolean;
};

const UNFOCUSED_STATE = Object.freeze({
  focused: false,
  focusVisible: false,
}) as FocusState;

/**
 * Marks a visible control box for the DOM backend's CSS focus rule and tracks
 * actual focus and visible-focus modality independently. The state remains for
 * non-painting behavior such as active borders and keyboard tooltips.
 *
 * Native has no CSS, so there the hook draws the mark itself: while the ring
 * is on and the control has focus, `focusRingVariables` holds an outline of
 * the ring `width` (4px by default) in the theme's `focusOutline` color (else
 * the glow color), outside the box, or inside it for a negative `offset`.
 * Library controls get it with no change. The hook learns of focus from the
 * `onFocus` and `onBlur` that the control spreads. React Native 0.85 sends
 * those on iOS only from text inputs, so an iOS pressable keeps the system
 * focus ring of Full Keyboard Access.
 *
 * The markers come in two spellings. Spread `focusRingProps` /
 * `focusTargetProps` on the library's primitives (`View`, `Pressable`,
 * `TextInput`), which turn their `dataSet` into `data-*` attributes; spread
 * `focusRingDomProps` / `focusTargetDomProps` on a raw DOM element such as a
 * `<button>`, which React DOM would otherwise leave unmarked. Either way the
 * host also needs `focusRingVariables` in its `style`. A raw host with a
 * resting shadow must set `--firna-focus-ring-base-shadow` instead of an
 * inline `box-shadow`, which would outrank the glow; only the DOM backend's
 * `View` rewrites that for you. On web the hook injects the stylesheet on the
 * client, once per document, so the glow needs no theme provider on either
 * web renderer. Static HTML still emits the stylesheet in `<head>`.
 *
 * A `descendant` host paints only while its marked target has visible focus.
 * Other focusable descendants — a clear, suffix, or chip-remove button inside
 * the frame — keep the browser's own outline so the focused action stays
 * distinguishable from the field.
 *
 * The `indicator` option picks what the markers ask for: the glow (`ring`),
 * the browser outline on the visible box (`outline`), or no focus styling at
 * all (`none`), which leaves the caller to show focus some other way.
 */
export function useFocusRing(options: FocusRingOptions = {}) {
  // Every indicator mode reads its rules from the stylesheet.
  useFocusRingStylesheet();
  const [focusState, setFocusState] = useState<FocusState>(UNFOCUSED_STATE);
  const focusedTargetRef = useRef<WebFocusTarget | null>(null);
  const theme = useSharedUiTheme();
  const color = options.color ?? theme.colors.primary;
  const { width, offset, alpha, target = "self" } = options;
  const indicator = options.indicator ?? theme.focusIndicator;
  const ringEnabled = indicator === "ring";
  const glowColor = focusRingColorFor(color, alpha);
  // The native outline takes a control's own `color`, as the web glow does,
  // else the theme's `focusOutline`, else the glow color.
  const outlineColor =
    options.color === undefined && theme.focusOutline !== undefined
      ? theme.focusOutline
      : glowColor;
  // The mark of the platform, built once. On native the focused
  // `focusRingVariables` is this same outline.
  const focusMark = useMemo(
    () => focusMarkStyleFor({ glowColor, outlineColor, width, offset }),
    [glowColor, outlineColor, width, offset],
  );
  // The web stylesheet paints the glow from these values, so focus does not
  // change them.
  const webVariables = useMemo(
    () => focusRingCssVariablesFor(color, width, alpha) as FocusRingVariables,
    [color, width, alpha],
  );
  const nativeVariables = focusState.focused ? focusMark : EMPTY_RING_VARIABLES;
  const focusRingVariables =
    Platform.OS === "web" ? webVariables : nativeVariables;
  const focusRingStyle = useMemo<ViewStyle>(() => {
    if (!ringEnabled) return EMPTY_RING_STYLE;
    return focusMark;
  }, [ringEnabled, focusMark]);
  const focusRingProps = useMemo<FocusRingHostProps>(
    () =>
      Platform.OS === "web"
        ? focusRingHostPropsFor({
            indicator,
            inset: (offset ?? 2) < 0,
            target,
          })
        : EMPTY_RING_PROPS,
    [indicator, offset, target],
  );
  const focusTargetProps = useMemo<FocusRingHostProps>(
    () =>
      Platform.OS === "web" && target !== "self"
        ? { dataSet: { firnaFocusTarget: "true" } }
        : EMPTY_RING_PROPS,
    [target],
  );
  const focusRingDomProps = useMemo<FocusRingDomProps>(
    () => focusRingDomPropsFor(focusRingProps),
    [focusRingProps],
  );
  const focusTargetDomProps = useMemo<FocusRingDomProps>(
    () => focusRingDomPropsFor(focusTargetProps),
    [focusTargetProps],
  );
  const syncFocusVisible = useCallback(() => {
    const target = focusedTargetRef.current;
    if (!target) return;
    const focusVisible = target.matches(":focus-visible");
    setFocusState((current) =>
      current.focused && current.focusVisible === focusVisible
        ? current
        : { focused: true, focusVisible },
    );
  }, []);
  const clearFocus = useCallback(
    function clearTrackedFocus() {
      const target = focusedTargetRef.current;
      target?.removeEventListener("blur", clearTrackedFocus);
      target?.removeEventListener("keydown", syncFocusVisible);
      target?.removeEventListener("pointerdown", syncFocusVisible);
      focusedTargetRef.current = null;
      setFocusState(UNFOCUSED_STATE);
    },
    [syncFocusVisible],
  );
  const onFocus = useCallback(
    (event?: FocusEventLike) => {
      clearFocus();
      const target = webFocusTarget(event);
      target?.addEventListener("blur", clearFocus, { once: true });
      target?.addEventListener("keydown", syncFocusVisible);
      target?.addEventListener("pointerdown", syncFocusVisible);
      focusedTargetRef.current = target;
      setFocusState({
        focused: true,
        focusVisible: target?.matches(":focus-visible") ?? true,
      });
    },
    [clearFocus, syncFocusVisible],
  );

  useEffect(
    () => () => {
      const target = focusedTargetRef.current;
      target?.removeEventListener("blur", clearFocus);
      target?.removeEventListener("keydown", syncFocusVisible);
      target?.removeEventListener("pointerdown", syncFocusVisible);
      focusedTargetRef.current = null;
    },
    [clearFocus, syncFocusVisible],
  );

  return {
    focusRingProps,
    focusTargetProps,
    // The same markers as literal `data-*` attributes for raw DOM hosts.
    focusRingDomProps,
    focusTargetDomProps,
    focusRingVariables: ringEnabled ? focusRingVariables : null,
    // Hydrated compatibility path for existing custom controls. Library
    // controls use the marker above so their focus glow also survives SSR.
    // On native it is the focus outline, which the caller applies on focus.
    focusRingStyle,
    // The resolved mode. `none` means no focus-only styling of any kind.
    indicator,
    ringEnabled,
    // Kept for source compatibility. CSS now owns outline removal.
    webOutlineReset: null as ViewStyle | null,
    focused: focusState.focused,
    focusVisible: focusState.focusVisible,
    onBlur: clearFocus,
    onFocus,
  };
}
