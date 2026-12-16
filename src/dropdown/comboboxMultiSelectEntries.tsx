/**
 * The option rows of {@link ComboboxMultiSelect}: a leading mark, a check on
 * each selected option, the empty-state row, and an optional footer row.
 */
import { Check } from "../primitives/icons";
import { Text, View } from "../primitives/reactNative";

import type { ComboboxMultiSelectStyles } from "./comboboxMultiSelectStyles";
import type { ComboboxMultiSelectOption } from "./comboboxMultiSelectTypes";
import type { DropdownListEntry } from "./dropdownListTypes";

export function entriesForOptions(
  options: ComboboxMultiSelectOption[],
  values: string[],
  onSelect: (value: string) => void,
  styles: ComboboxMultiSelectStyles,
  footer?: string,
): DropdownListEntry[] {
  const optionRows: DropdownListEntry[] = options.map((option) => {
    const selected = values.includes(option.value);
    return {
      id: option.value,
      label: option.label,
      leading: ({ inverted }) => (
        <OptionMark
          inverted={inverted ?? false}
          option={option}
          styles={styles}
        />
      ),
      onPress: () => onSelect(option.value),
      // Tinted from the row's content color rather than pinned to `primaryDeep`,
      // which all but vanishes (~1.3:1) on the solid active fill.
      right: selected
        ? ({ color }: { color: string }) => <Check color={color} size={15} />
        : null,
      selected,
      type: "item",
    };
  });
  const rows: DropdownListEntry[] =
    optionRows.length > 0
      ? optionRows
      : [{ id: "empty", label: "No matching options", type: "section" }];
  if (footer) {
    rows.push({ id: "footer", label: footer, type: "section" });
  }
  return rows;
}

/**
 * The round letter mark before an option label. It is filled with the option
 * color, or `primary`, under an `onSolid` letter. On an inverted row the fill
 * is `primary` too, so the mark swaps the two colors: it keeps the contrast of
 * its letter and stays a visible circle on the fill.
 */
function OptionMark({
  inverted,
  option,
  styles,
}: {
  inverted: boolean;
  option: ComboboxMultiSelectOption;
  styles: ComboboxMultiSelectStyles;
}) {
  return (
    <View
      style={[
        styles.mark,
        inverted ? styles.markInverted : null,
        option.color && !inverted ? { backgroundColor: option.color } : null,
      ]}
    >
      <Text
        style={[
          styles.markText,
          inverted ? styles.markTextInverted : null,
          option.color && inverted ? { color: option.color } : null,
        ]}
      >
        {option.mark ?? option.label[0] ?? "?"}
      </Text>
    </View>
  );
}
