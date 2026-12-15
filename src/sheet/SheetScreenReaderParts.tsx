/**
 * The parts of the native bottom sheet that exist for screen readers. Only
 * `BottomSheetShell` uses them.
 */
import { BottomSheetHandle } from "@gorhom/bottom-sheet";
import type { BottomSheetHandleProps } from "@gorhom/bottom-sheet";
import { Pressable, StyleSheet } from "../primitives/reactNative";

type SheetBackdropButtonProps = {
  /** The button's name, such as "Close". */
  label: string;
  /** Closes the sheet as a backdrop tap does. */
  onClose: () => void;
};

/**
 * The dimmed area as screen readers reach it: a button behind the sheet that
 * fills the screen. gorhom's backdrop lies on top and takes every touch.
 * VoiceOver's double tap runs `onAccessibilityTap`; without it, iOS taps the
 * middle of the screen, which a tall sheet covers. TalkBack's double tap
 * clicks the focusable view, which runs `onPress`.
 */
export function SheetBackdropButton({
  label,
  onClose,
}: SheetBackdropButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onAccessibilityTap={onClose}
      onPress={onClose}
      style={StyleSheet.absoluteFill}
    />
  );
}

/**
 * gorhom's grip, out of the accessibility tree. gorhom makes it an
 * "adjustable" item named "Bottom sheet handle", but no part of gorhom acts on
 * the adjustable gestures, and a sheet with one height cannot extend or
 * shrink. A touch still drags the grip.
 */
export function SheetGrip(props: BottomSheetHandleProps) {
  return (
    <BottomSheetHandle
      {...props}
      accessibilityHint={null}
      accessibilityLabel={null}
      accessibilityRole={null}
      accessible={false}
    />
  );
}
