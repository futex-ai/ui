/**
 * The prop contract of the box of {@link ComboboxMultiSelect}, which both
 * platform builds (`ComboboxMultiSelectBox.tsx` native,
 * `ComboboxMultiSelectBox.web.tsx` web) implement.
 */
import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "../primitives/reactNative";

import type { FocusRingHostProps } from "../focusRingHost";

export type ComboboxMultiSelectBoxProps = FocusRingHostProps & {
  /** The chips and the search field. */
  children: ReactNode;
  /**
   * While the results are open: closes them. Native takes the VoiceOver
   * escape gesture with it, from the search field and the chips.
   */
  onEscape?: () => void;
  /** A press on the box: focus the search field and open the results. */
  onPress: () => void;
  style: StyleProp<ViewStyle>;
};

/** What the search field reports to the control. */
export type ComboboxFieldOptions = {
  /** The new query, on each change of the text. */
  onQueryChange: (query: string) => void;
  /** Opens the results. */
  openResults: () => void;
};
