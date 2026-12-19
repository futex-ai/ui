/** Shared on/off toggle switch. */
import { useMemo } from "react";
import {
  Platform,
  Pressable,
  StyleProp,
  View,
  ViewStyle,
} from "../primitives/reactNative";

import type { ControlSize } from "../controlSize";
import { devWarn } from "../devWarn";
import { type FocusIndicator, useFocusRing } from "../focusRing";
import { useSharedUiTheme } from "../theme";
import { useTouchSurface } from "../touchSurface";
import { useReducedMotion } from "../useReducedMotion";

import { createSwitchStyles, createTouchSwitchStyles } from "./switchStyles";

type SwitchKeyboardEvent = {
  key?: string;
  nativeEvent?: { key?: string };
  preventDefault?: () => void;
  stopPropagation?: () => void;
};

export type SwitchProps = {
  /**
   * Accessible name for the switch. Required unless `aria-labelledby` points at
   * a visible label (the row-label pattern), so the control is never announced
   * anonymously (WCAG 2.1 — 4.1.2 Name, Role, Value, A).
   */
  accessibilityLabel?: string;
  /**
   * `nativeID` of a visible label element that names this switch. Prefer this
   * over `accessibilityLabel` when a visible row label exists, so the accessible
   * name matches the visible text (WCAG 2.1 — 2.5.3 Label in Name, A).
   */
  "aria-labelledby"?: string;
  disabled?: boolean;
  /**
   * How this control shows keyboard focus: the shared `ring` glow, the
   * browser's `outline`, or `none` for no focus styling at all, which leaves
   * the caller to show focus some other way (WCAG 2.1 — 2.4.7 Focus Visible,
   * AA). Defaults to the theme's `focusIndicator`.
   */
  focusIndicator?: FocusIndicator;
  onValueChange?: (value: boolean) => void;
  /**
   * Control density: `xs`, `sm`, `md` (default), or `lg`. The switch has no
   * dense design, so `xs` draws the `sm` switch.
   */
  size?: ControlSize;
  /** Test identifier forwarded to the root element (`data-testid` on web). */
  testID?: string;
  trackStyle?: StyleProp<ViewStyle>;
  value: boolean;
};

export function Switch({
  accessibilityLabel,
  "aria-labelledby": ariaLabelledBy,
  disabled = false,
  focusIndicator,
  onValueChange,
  size = "md",
  testID,
  trackStyle,
  value,
}: SwitchProps) {
  const theme = useSharedUiTheme();
  // On a touch surface the switch keeps its drawing, and its target grows.
  const touch = useTouchSurface();
  const styles = useMemo(
    () =>
      touch
        ? createTouchSwitchStyles(theme, size)
        : createSwitchStyles(theme, size),
    [theme, size, touch],
  );
  const reducedMotion = useReducedMotion();
  // Draw the focus ring just outside the track so its contrast is measured
  // against the page surface, not the track fill. The Pressable padding leaves
  // clearance and sets no `overflow: hidden`, so the outset ring is not clipped
  // in the off (light) or the on (primary) state (2.4.7 AA). The default ring
  // is the soft glow, below 3:1 against the page surface; on native a theme
  // that needs 3:1 sets `focusOutline`.
  const focus = useFocusRing({
    indicator: focusIndicator,
    target: "parent",
  });
  const disabledState = disabled || !onValueChange;
  const toggle = () => onValueChange?.(!value);
  // Space only. React Native Web's press responder binds Spacebar to `button`
  // roles alone, so a `switch` has to press itself — but it binds Enter to every
  // role, on keyup, while this handler runs on keydown. Claiming Enter here too
  // would toggle twice and leave the key looking dead, and the responder cannot
  // be called off from inside the handler: `Pressable` runs its own key handler
  // before this one and has already armed the keyup listener by then.
  const handleKeyDown = (event: SwitchKeyboardEvent) => {
    const key = event.nativeEvent?.key ?? event.key;
    if (disabledState || (key !== " " && key !== "Spacebar")) {
      return;
    }
    event.preventDefault?.(); // and do not scroll the page
    event.stopPropagation?.();
    toggle();
  };
  const keyProps = Platform.OS === "web" ? { onKeyDown: handleKeyDown } : {};

  if (!accessibilityLabel && !ariaLabelledBy) {
    devWarn(
      "Switch: provide `accessibilityLabel` or `aria-labelledby` so the switch has an accessible name (WCAG 4.1.2).",
    );
  }

  const knobTransition =
    Platform.OS === "web" && !reducedMotion
      ? ({ transition: "left 0.15s ease" } as unknown as ViewStyle)
      : null;

  return (
    <Pressable
      {...focus.focusTargetProps}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: disabledState }}
      aria-checked={value}
      aria-labelledby={ariaLabelledBy}
      disabled={disabledState}
      onBlur={focus.onBlur}
      onFocus={focus.onFocus}
      onPress={toggle}
      style={styles.pressable}
      testID={testID}
      {...keyProps}
    >
      <View
        {...focus.focusRingProps}
        style={[
          styles.track,
          value ? styles.trackOn : null,
          disabledState ? styles.trackDisabled : null,
          trackStyle,
          // The track is the painted child of the focusable Pressable. Its CSS
          // marker moves the glow, or the `outline` mode's UA outline, to this
          // box; under `none` it only strips the Pressable's own outline.
          focus.focusRingVariables,
        ]}
      >
        <View
          style={[styles.knob, value ? styles.knobOn : null, knobTransition]}
        />
      </View>
    </Pressable>
  );
}
