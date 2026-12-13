/**
 * Web build of the box of {@link ComboboxMultiSelect}: one press target around
 * the chips and the search field, which focuses the field and opens the
 * results. A web screen reader reaches each control inside it, and Escape on
 * the field closes the results, so the web has no escape-gesture props. The
 * native build (`ComboboxMultiSelectBox.tsx`) says why native differs.
 */
import { Pressable } from "../primitives/reactNative";

import type {
  ComboboxMultiSelectBoxProps,
  ComboboxResultsEscapeOptions,
} from "./comboboxMultiSelectBoxTypes";

/** A press on a chip reaches the box around it, so no chip passes it on. */
export const comboboxChipTouch = { chip: undefined, text: undefined } as const;

export function ComboboxMultiSelectBox({
  children,
  onPress,
  style,
  ...focusRingProps
}: ComboboxMultiSelectBoxProps) {
  return (
    <Pressable
      {...focusRingProps}
      onPress={onPress}
      style={style}
      tabIndex={-1}
    >
      {children}
    </Pressable>
  );
}

export function comboboxResultsEscapeProps(
  _options: ComboboxResultsEscapeOptions,
): Record<string, never> {
  return {};
}
