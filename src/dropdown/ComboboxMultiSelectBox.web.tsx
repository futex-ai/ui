/**
 * Web build of the box of {@link ComboboxMultiSelect}: one press target around
 * the chips and the search field, which focuses the field and opens the
 * results. A web screen reader reaches each control inside it. The web has no
 * escape gesture: Escape on the field closes the results, and ArrowDown or
 * Enter opens them again. The native build (`ComboboxMultiSelectBox.tsx`) says
 * why native differs.
 */
import { Pressable } from "../primitives/reactNative";

import type {
  ComboboxFieldOptions,
  ComboboxMultiSelectBoxProps,
} from "./comboboxMultiSelectBoxTypes";

/** A press on a chip reaches the box around it, so no chip passes it on. */
export const comboboxChipTouch = { chip: undefined, text: undefined } as const;

export function ComboboxMultiSelectBox({
  children,
  contentStyle,
  onEscape: _onEscape,
  onPress,
  style,
  ...focusRingProps
}: ComboboxMultiSelectBoxProps) {
  return (
    <Pressable
      {...focusRingProps}
      onPress={onPress}
      style={[contentStyle, style]}
      tabIndex={-1}
    >
      {children}
    </Pressable>
  );
}

/** Props for the search field: on web, only the query. */
export function comboboxFieldProps({ onQueryChange }: ComboboxFieldOptions) {
  return { onChangeText: onQueryChange };
}
