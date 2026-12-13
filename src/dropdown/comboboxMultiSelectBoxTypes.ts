/**
 * The prop contract of the box of {@link ComboboxMultiSelect}, which both
 * platform builds (`ComboboxMultiSelectBox.tsx` native,
 * `ComboboxMultiSelectBox.web.tsx` web) implement.
 */
import type { ReactNode, RefObject } from "react";
import type {
  StyleProp,
  TextInput,
  ViewStyle,
} from "../primitives/reactNative";

import type { FocusRingHostProps } from "../focusRingHost";

export type ComboboxMultiSelectBoxProps = FocusRingHostProps & {
  /** The chips and the search field. */
  children: ReactNode;
  /** A press on the box: focus the search field and open the results. */
  onPress: () => void;
  style: StyleProp<ViewStyle>;
};

/** What the escape gesture of the open results reads and changes. */
export type ComboboxResultsEscapeOptions = {
  inputRef: RefObject<TextInput | null>;
  open: boolean;
  setOpen: (open: boolean) => void;
};
