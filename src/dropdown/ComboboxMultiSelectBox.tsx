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
 * - While the results are open, the VoiceOver escape gesture from the field or
 *   a chip closes them and moves VoiceOver back to the field. The results
 *   take the gesture themselves (`ComboboxPopover.tsx`).
 * - After a close, a press on the field, which keeps its focus, and typing
 *   open the results again.
 *
 * - The box paints its border and its focus mark on an outer view and clips
 *   the chips and the field with an inner view, as `contentStyle` says.
 *
 * The web build (`ComboboxMultiSelectBox.web.tsx`) keeps one press target
 * around the chips and the field.
 */
import { Pressable, StyleSheet, View } from "../primitives/reactNative";

import { escapeGestureProps } from "../escapeGesture";

import type {
  ComboboxFieldOptions,
  ComboboxMultiSelectBoxProps,
} from "./comboboxMultiSelectBoxTypes";

/** Lets a press on a chip's text, or on the summary chip, reach the tap target. */
export const comboboxChipTouch = { chip: "box-none", text: "none" } as const;

export function ComboboxMultiSelectBox({
  children,
  contentStyle,
  onEscape,
  onPress,
  style,
}: ComboboxMultiSelectBoxProps) {
  return (
    <View {...escapeGestureProps(onEscape)} style={style}>
      <View style={[contentStyle, boxStyles.content]}>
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
    </View>
  );
}

const boxStyles = StyleSheet.create({
  // The inner view fills the box, and it shrinks to the fixed height of a
  // single-line box, so that it clips what does not fit, as the box did.
  content: { flexGrow: 1, flexShrink: 1 },
});

/**
 * Props for the search field. A field that keeps its focus fires no new
 * `onFocus`, so a press on it, and typing in it, open the results again.
 */
export function comboboxFieldProps({
  onQueryChange,
  openResults,
}: ComboboxFieldOptions) {
  return {
    onChangeText: (query: string) => {
      onQueryChange(query);
      openResults();
    },
    onPress: openResults,
  };
}
