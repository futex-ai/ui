/**
 * A stand-in for `@gorhom/bottom-sheet` 5.2.14 in the native render tests.
 *
 * It draws the tree that gorhom draws, with gorhom's accessibility defaults,
 * so a test sees the accessibility elements that VoiceOver sees. The paths are
 * under `lib/module/components/` of the package:
 * - `BottomSheet` gives the view that holds its children `accessible` (default
 *   `true`), `accessibilityRole` (default `"adjustable"`), and
 *   `accessibilityLabel` (default `"Bottom Sheet"`). A `null` clears a default
 *   (`bottomSheet/constants.js:27-29`, `bottomSheet/BottomSheet.js:85-87`,
 *   `:1273-1281`, `bottomSheet/BottomSheetContent.js:174-181`).
 * - It draws `handleComponent`, by default `BottomSheetHandle`, an accessible,
 *   adjustable view named "Bottom sheet handle" (`bottomSheetHandle/
 *   constants.js`, `bottomSheetHandle/BottomSheetHandle.js`). A `null` handle
 *   draws none.
 * - `BottomSheetBackdrop` is an accessible button named "Bottom sheet
 *   backdrop", and it draws its `children`
 *   (`bottomSheetBackdrop/constants.js:8-11`). Its box takes the caller's
 *   `style` and the `opacity` that gorhom reaches when the sheet is open.
 * - `ref.close()` records the request in {@link sheetCloseRequests} and runs
 *   `onClose` at once, where gorhom first animates the sheet down.
 */
import { createElement, useImperativeHandle } from "react";
import type { ComponentType, ReactNode, Ref } from "react";

import { ScrollView, View } from "./reactNative";

type HostProps = { [prop: string]: unknown; children?: ReactNode };

type NullableAccessibilityProps = {
  accessibilityHint?: string | null;
  accessibilityLabel?: string | null;
  accessibilityRole?: string | null;
  accessible?: boolean | null;
};

/** One entry for each `close()` call on a sheet handle, in call order. */
export const sheetCloseRequests: string[] = [];

export function resetSheetCloseRequests(): void {
  sheetCloseRequests.length = 0;
}

type SheetPartProps = { animatedIndex: number; animatedPosition: number };

type BottomSheetProps = NullableAccessibilityProps & {
  backdropComponent?: ComponentType<SheetPartProps>;
  children?: ReactNode;
  handleComponent?: ComponentType<SheetPartProps> | null;
  onClose?: () => void;
  ref?: Ref<{ close(): void }>;
};

export function BottomSheetHandle({
  accessibilityHint = "Drag up or down to extend or minimize the bottom sheet",
  accessibilityLabel = "Bottom sheet handle",
  accessibilityRole = "adjustable",
  accessible = true,
}: NullableAccessibilityProps & SheetPartProps) {
  return createElement(View, {
    accessibilityHint: accessibilityHint ?? undefined,
    accessibilityLabel: accessibilityLabel ?? undefined,
    accessibilityRole: accessibilityRole ?? undefined,
    accessible: accessible ?? undefined,
  });
}

export default function BottomSheet({
  accessibilityLabel = "Bottom Sheet",
  accessibilityRole = "adjustable",
  accessible = true,
  backdropComponent: Backdrop,
  children,
  handleComponent: Handle = BottomSheetHandle,
  onClose,
  ref,
}: BottomSheetProps) {
  useImperativeHandle(ref, () => ({
    close: () => {
      sheetCloseRequests.push("close");
      onClose?.();
    },
  }));
  return createElement(
    View,
    null,
    Backdrop
      ? createElement(Backdrop, { animatedIndex: 0, animatedPosition: 0 })
      : null,
    createElement(
      View,
      {
        accessibilityLabel: accessibilityLabel ?? undefined,
        accessibilityRole: accessibilityRole ?? undefined,
        accessible: accessible ?? undefined,
      },
      children,
    ),
    Handle
      ? createElement(Handle, { animatedIndex: 0, animatedPosition: 0 })
      : null,
  );
}

export function BottomSheetBackdrop({
  accessibilityHint = "Tap to close the bottom sheet",
  accessibilityLabel = "Bottom sheet backdrop",
  accessibilityRole = "button",
  accessible = true,
  children,
  opacity,
  style,
}: NullableAccessibilityProps & {
  children?: ReactNode;
  opacity?: number;
  style?: HostProps["style"];
}) {
  return createElement(
    View,
    {
      accessibilityHint: accessibilityHint ?? "Tap to close the Bottom Sheet",
      accessibilityLabel: accessibilityLabel ?? undefined,
      accessibilityRole: accessibilityRole ?? undefined,
      accessible: accessible ?? undefined,
      style: [style, { opacity }],
    },
    children,
  );
}

export function BottomSheetScrollView(props: HostProps) {
  return createElement(ScrollView, props);
}

export function BottomSheetView(props: HostProps) {
  return createElement(View, props);
}
