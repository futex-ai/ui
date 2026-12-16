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
  /** The painted box: its border, its fill, its size, and its focus mark. */
  style: StyleProp<ViewStyle>;
  /**
   * The row of chips and the search field, with the single-line clip. Native
   * puts it on an inner view, so that the painted box does not clip: on iOS,
   * an outline or a shadow on a view that clips makes React Native move the
   * view's children, and the focused field then loses its keyboard. The web
   * merges it under `style`, into the one box.
   */
  contentStyle: StyleProp<ViewStyle>;
};

/** What the search field reports to the control. */
export type ComboboxFieldOptions = {
  /** The new query, on each change of the text. */
  onQueryChange: (query: string) => void;
  /** Opens the results. */
  openResults: () => void;
};
