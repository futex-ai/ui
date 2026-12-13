/**
 * Native build of the box of {@link ComboboxMultiSelect}: its chips and search
 * field, as a screen reader reaches them.
 *
 * - The box is a plain view, so the search field and each chip's Remove button
 *   are items of their own. A `Pressable` around them would be one
 *   accessibility element, and VoiceOver does not enter such an element.
 * - A press on the box focuses the search field and opens the results,
 *   through a tap target behind the chips and the field. No screen reader
 *   reaches the tap target; the field opens the results when it takes focus.
 *   A chip lets a press on its text through to the tap target, so a press
 *   anywhere on the box focuses the field.
 * - While the results are open, the VoiceOver escape gesture closes them and
 *   moves VoiceOver back to the search field. While they are closed, the
 *   gesture passes on to the form around the control.
 *
 * The web build (`ComboboxMultiSelectBox.web.tsx`) keeps one press target
 * around the chips and the field.
 */
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  View,
} from "../primitives/reactNative";
import type { ViewProps } from "../primitives/reactNative";

import type {
  ComboboxMultiSelectBoxProps,
  ComboboxResultsEscapeOptions,
} from "./comboboxMultiSelectBoxTypes";

/** Lets a press on a chip's text, or on the summary chip, reach the tap target. */
export const comboboxChipTouch = { chip: "box-none", text: "none" } as const;

export function ComboboxMultiSelectBox({
  children,
  onPress,
  style,
}: ComboboxMultiSelectBoxProps) {
  return (
    <View style={style}>
      <Pressable
        accessibilityElementsHidden
        accessible={false}
        focusable={false}
        importantForAccessibility="no-hide-descendants"
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

/**
 * Props for the root view of the control. iOS offers the escape gesture to the
 * focused element and then to each view above it, so the root view takes it
 * from the search field, the chips, and the open results.
 */
export function comboboxResultsEscapeProps({
  inputRef,
  open,
  setOpen,
}: ComboboxResultsEscapeOptions): Pick<ViewProps, "onAccessibilityEscape"> {
  if (!open) {
    return {};
  }
  return {
    onAccessibilityEscape: () => {
      setOpen(false);
      const input = inputRef.current;
      if (input) {
        AccessibilityInfo.sendAccessibilityEvent(input, "focus");
      }
    },
  };
}
