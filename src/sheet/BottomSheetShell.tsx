/**
 * Internal native bottom-sheet shell: the `@gorhom/bottom-sheet` + RN `Modal`
 * wiring shared by {@link Sheet} and the modal module's `bottom-sheet`
 * placement, so the gesture / backdrop / scroll plumbing lives in exactly one
 * place. NOT part of the public `@firna/ui/sheet` surface — it is imported by
 * the sheet and modal builds directly.
 *
 * The sheet lives inside an RN `Modal` (+ a `GestureHandlerRootView` so gestures
 * work in the Modal's isolated view tree), which keeps consumers from needing a
 * `BottomSheetModalProvider` — only the `@gorhom/bottom-sheet` / reanimated /
 * gesture-handler peer deps installed.
 *
 * Screen readers reach the sheet as follows (WCAG 2.1.1, 4.1.2):
 * - Each title, field, and button inside is an item of its own. gorhom makes
 *   the view that holds the content one accessibility element by default, and
 *   VoiceOver does not enter such an element, so the shell turns that off.
 * - While the sheet is dismissible, the dimmed area is a button named
 *   `backdropLabel`. While it is not, the dimmed area is no item. gorhom's
 *   grip is no item either (`SheetScreenReaderParts.tsx`).
 * - Android Back and a press on the dimmed area close the sheet through one
 *   path, the animated close of a backdrop tap, and only while the sheet is
 *   dismissible. The VoiceOver escape gesture (a two-finger Z) first closes
 *   the most recently opened combobox results or dialog inside the sheet,
 *   then the sheet through the same path (`escapeGesture.ts`).
 */
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { useCallback, useMemo, useRef } from "react";
import type { ComponentRef, ReactNode, RefObject } from "react";
import { Modal, StyleSheet } from "../primitives/reactNative";
import type { StyleProp, ViewStyle } from "../primitives/reactNative";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import {
  EscapeLayerParent,
  escapeGestureProps,
  useEscapeLayer,
} from "../escapeGesture";
import { dispatchEscape } from "../escapeLayer";
import type { SharedUiTheme } from "../theme";
import { useSharedUiTheme } from "../theme";

import { SheetBackdropButton, SheetGrip } from "./SheetScreenReaderParts";

/**
 * Re-types a seam style for `@gorhom/bottom-sheet`, whose props are declared
 * with `react-native`'s own `ViewStyle`. The seam's is a superset — it also
 * types the web-only CSS keys (`transition`, `position: "fixed"`, and friends)
 * — so the two are not interchangeable in this direction. This shell only ever
 * renders on native, where those keys never appear, so the value is passed
 * through unchanged.
 */
function nativeStyle<T>(style: StyleProp<ViewStyle>): T {
  return style as unknown as T;
}

/** Imperative handle for the underlying sheet, so a caller can animate it closed. */
export type BottomSheetHandle = ComponentRef<typeof BottomSheet>;

export type BottomSheetShellProps = {
  /**
   * Screen-reader name of the dimmed area, a button that closes the sheet
   * while it is dismissible. Default `"Close"`.
   */
  backdropLabel?: string;
  /** Body content, rendered below any `header`. */
  children: ReactNode;
  /** Extra padding/styles merged onto the scroll content container. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Backdrop tap, pan-down, Android back, and escape-gesture close (default `true`). */
  dismissible?: boolean;
  /** Footer node pinned after the body inside the scroll column. */
  footer?: ReactNode;
  /** Header node rendered above the body inside the scroll column. */
  header?: ReactNode;
  /** Accessible name announced on the scroll surface (WCAG 4.1.2). */
  label: string;
  /** Cap on the sheet's dynamic content height (px). */
  maxHeight?: number;
  /** Fires once the sheet has animated closed (gorhom `onClose`). */
  onClose: () => void;
  /** Controlled visibility of the backing RN `Modal`. */
  open: boolean;
  /** Wrap body content in the sheet scroller. Defaults to `true`. */
  scroll?: boolean;
  /** Imperative handle so the caller can animate the sheet closed. */
  sheetRef?: RefObject<BottomSheetHandle | null>;
  /** Test identifier forwarded to the root element (`data-testid` on web). */
  testID?: string;
};

export function BottomSheetShell({
  backdropLabel = "Close",
  children,
  contentContainerStyle,
  dismissible = true,
  footer,
  header,
  label,
  maxHeight,
  onClose,
  open,
  scroll = true,
  sheetRef,
  testID,
}: BottomSheetShellProps) {
  const theme = useSharedUiTheme();
  const styles = useMemo(() => createShellStyles(theme), [theme]);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Animates the sheet down, as a backdrop tap does; gorhom's `onClose` then
  // fires the caller's `onClose`. A non-dismissible sheet ignores the request.
  const requestDismiss = useCallback(() => {
    if (dismissible) {
      sheetRef?.current?.close();
    }
  }, [dismissible, sheetRef]);
  // While open, the sheet is a layer of the escape stack, and the overlays
  // inside it stay above it, so its escape gesture closes them first.
  const escapeLayer = useEscapeLayer(open ? requestDismiss : undefined);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        // The touch target only. The button below speaks for the dimmed area.
        accessibilityLabel={null}
        accessibilityRole={null}
        accessible={false}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        // The theme's scrim carries its own opacity.
        opacity={theme.scrim === undefined ? 0.36 : 1}
        pressBehavior={dismissible ? "close" : "none"}
        style={
          theme.scrim === undefined
            ? props.style
            : [props.style, { backgroundColor: theme.scrim }]
        }
      />
    ),
    [dismissible, theme.scrim],
  );

  return (
    <Modal
      animationType="none"
      // Android back animates the sheet down; a non-dismissible sheet
      // swallows the press.
      onRequestClose={requestDismiss}
      statusBarTranslucent
      testID={testID}
      transparent
      visible={open}
    >
      <GestureHandlerRootView
        // iOS offers the escape gesture to the focused element and then to
        // each view above it, and this view holds every item of the sheet.
        {...escapeGestureProps(dispatchEscape)}
        style={styles.flex}
      >
        <EscapeLayerParent value={escapeLayer}>
          {dismissible ? (
            <SheetBackdropButton
              label={backdropLabel}
              onClose={requestDismiss}
            />
          ) : null}
          <BottomSheet
            // gorhom makes the content view one accessibility element named
            // "Bottom Sheet", which hides every item inside it from VoiceOver.
            accessibilityLabel={null}
            accessibilityRole={null}
            accessible={false}
            backdropComponent={renderBackdrop}
            backgroundStyle={styles.background}
            enableDynamicSizing
            enablePanDownToClose={dismissible}
            handleComponent={SheetGrip}
            handleIndicatorStyle={styles.handleIndicator}
            index={0}
            maxDynamicContentSize={maxHeight}
            onClose={() => onCloseRef.current()}
            ref={sheetRef}
          >
            {scroll ? (
              <BottomSheetScrollView
                accessibilityLabel={label}
                accessibilityViewIsModal
                contentContainerStyle={nativeStyle([
                  styles.content,
                  contentContainerStyle,
                ])}
              >
                {header}
                {children}
                {footer}
              </BottomSheetScrollView>
            ) : (
              <BottomSheetView
                accessibilityLabel={label}
                accessibilityViewIsModal
                style={nativeStyle([styles.content, contentContainerStyle])}
              >
                {header}
                {children}
                {footer}
              </BottomSheetView>
            )}
          </BottomSheet>
        </EscapeLayerParent>
      </GestureHandlerRootView>
    </Modal>
  );
}

function createShellStyles(theme: SharedUiTheme) {
  return StyleSheet.create({
    background: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radii.lg,
    },
    // Fixed bottom inset stands in for a true safe-area inset (that would add a
    // `react-native-safe-area-context` peer dep — a deliberate follow-up).
    content: { paddingBottom: 28 },
    flex: { flex: 1 },
    handleIndicator: { backgroundColor: theme.colors.border2, width: 40 },
  });
}
