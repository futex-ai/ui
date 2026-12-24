/**
 * Native (iOS/Android) modal frame. Mirrors the caller seam of the web frame
 * (`WebModalFrame.web.tsx`) but renders through a React Native `Modal` overlay:
 *
 * - `placement="bottom-sheet"` delegates to the shared `BottomSheetShell` (the
 *   gorhom-backed sheet: drag/flick to dismiss, spring motion, a backdrop that
 *   dims with the drag, content-sized height), injecting only this frame's own
 *   header/footer chrome.
 * - `placement="center"` is a plain centered dialog (fade in/out).
 *
 * The sheet's gesture/backdrop plumbing lives in `BottomSheetShell` (inside an
 * RN `Modal` + a `GestureHandlerRootView`), which keeps the component self
 * contained — consumers don't need a `BottomSheetModalProvider`, only the
 * bottom-sheet / reanimated / gesture-handler peer deps installed.
 *
 * `accessibilityViewIsModal` confines assistive tech to the surface (works
 * natively, unlike RNW — hence the web frame's manual `inert` focus trap).
 * The VoiceOver escape gesture first closes the most recently opened combobox
 * results or dialog inside the frame (`escapeGesture.ts`). Then it closes both
 * placements under the same policy as Android back.
 */
import { useCallback, useMemo, useRef } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "../primitives/reactNative";

import {
  EscapeLayerParent,
  escapeGestureProps,
  useEscapeLayer,
} from "../escapeGesture";
import { dispatchEscape } from "../escapeLayer";
import { BottomSheetShell } from "../sheet/BottomSheetShell";
import type { BottomSheetHandle } from "../sheet/BottomSheetShell";
import type { SharedUiTheme } from "../theme";
import { useSharedUiTheme } from "../theme";

import type { WebModalFrameProps } from "./types";
import { WebModalHeaderControls } from "./WebModalHeaderControls";
import { DEFAULT_MODAL_SCRIM } from "./webModalFrameStyles";
import { webModalCanClose, webModalMaxWidth } from "./webModalModel";
import type { WebModalCloseSource } from "./webModalModel";

export function WebModalFrame({
  accessibilityLabel,
  backdropLabel,
  body,
  children,
  closeDisabled = false,
  closeLabel,
  dismissible = true,
  footer,
  bodyStyle,
  footerStyle,
  headerActions,
  headerStyle,
  onClose,
  placement = "center",
  scroll = true,
  showCloseButton = true,
  size = "md",
  subtitleStyle,
  surfaceStyle,
  subtitle,
  testID,
  title,
  titleStyle,
  visible = true,
}: WebModalFrameProps) {
  const theme = useSharedUiTheme();
  const styles = useMemo(() => createNativeModalStyles(theme), [theme]);
  const sheet = placement === "bottom-sheet";
  const sheetRef = useRef<BottomSheetHandle | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const policy = { closeDisabled, dismissible };
  const canDismiss = webModalCanClose(policy, "backdrop");
  const content = body ?? children;

  // Close button / Android back animate the sheet down (gorhom's `onClose` then
  // fires the caller's `onClose`); for the centered dialog we close directly.
  const requestClose = useCallback(
    (source: WebModalCloseSource) => {
      if (!webModalCanClose({ closeDisabled, dismissible }, source)) {
        return;
      }
      if (placement === "bottom-sheet") {
        sheetRef.current?.close();
      } else {
        onCloseRef.current();
      }
    },
    [closeDisabled, dismissible, placement],
  );
  // The bottom sheet holds its own escape layer. While the centered dialog is
  // open, it is a layer of the escape stack, and the overlays inside it stay
  // above it, so its escape gesture closes them first.
  const escapeLayer = useEscapeLayer(
    !sheet && visible ? () => requestClose("escape") : undefined,
  );

  const header = (
    <View style={[styles.header, headerStyle]}>
      <View style={styles.titleBlock}>
        <Text accessibilityRole="header" style={[styles.title, titleStyle]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, subtitleStyle]}>{subtitle}</Text>
        ) : null}
      </View>
      <WebModalHeaderControls
        closeDisabled={closeDisabled}
        closeLabel={closeLabel ?? `Close ${title}`}
        headerActions={headerActions}
        onClose={() => requestClose("closeButton")}
        showCloseButton={showCloseButton}
      />
    </View>
  );

  const footerBlock = footer ? (
    <View style={[styles.footer, footerStyle]}>{footer}</View>
  ) : null;

  if (sheet) {
    // The bottom-sheet mechanics (gorhom + RN Modal + backdrop + scroll) live in
    // the shared shell; the modal only injects its own chrome (header/footer).
    return (
      <BottomSheetShell
        backdropLabel={backdropLabel}
        dismissible={canDismiss}
        footer={footerBlock}
        header={header}
        label={accessibilityLabel ?? title}
        onClose={() => onCloseRef.current()}
        open={visible}
        scroll={scroll}
        sheetRef={sheetRef}
        testID={testID}
      >
        <View style={[styles.body, bodyStyle]}>{content}</View>
      </BottomSheetShell>
    );
  }

  return (
    <Modal
      animationType="fade"
      onRequestClose={() => requestClose("escape")}
      statusBarTranslucent
      testID={testID}
      transparent
      visible={visible}
    >
      <Pressable
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={() => requestClose("backdrop")}
        style={styles.backdrop}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        pointerEvents="box-none"
        style={styles.center}
      >
        <View
          accessibilityLabel={accessibilityLabel ?? title}
          accessibilityViewIsModal
          // iOS offers the escape gesture to the focused element and then to
          // each view above it, and this view holds every item of the dialog.
          {...escapeGestureProps(dispatchEscape)}
          style={[
            styles.surface,
            { maxWidth: webModalMaxWidth(size) },
            surfaceStyle,
          ]}
        >
          <EscapeLayerParent value={escapeLayer}>
            {header}
            {scroll ? (
              <ScrollView contentContainerStyle={[styles.body, bodyStyle]}>
                {content}
              </ScrollView>
            ) : (
              <View style={[styles.body, bodyStyle]}>{content}</View>
            )}
            {footerBlock}
          </EscapeLayerParent>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createNativeModalStyles(theme: SharedUiTheme) {
  const baseText = { fontFamily: theme.fonts.sans } as const;
  return StyleSheet.create({
    backdrop: {
      backgroundColor: theme.scrim ?? DEFAULT_MODAL_SCRIM,
      bottom: 0,
      left: 0,
      position: "absolute",
      right: 0,
      top: 0,
    },
    body: { gap: 12, padding: 14, paddingTop: 0 },
    center: {
      alignItems: "center",
      bottom: 0,
      justifyContent: "center",
      left: 0,
      padding: 24,
      position: "absolute",
      right: 0,
      top: 0,
    },
    footer: {
      borderTopColor: theme.colors.border,
      borderTopWidth: 1,
      flexDirection: "row",
      gap: 8,
      justifyContent: "flex-end",
      padding: 14,
      paddingTop: 12,
    },
    header: {
      alignItems: "flex-start",
      flexDirection: "row",
      gap: 12,
      justifyContent: "space-between",
      padding: 14,
      paddingBottom: 12,
    },
    subtitle: {
      ...baseText,
      color: theme.colors.ink2,
      fontSize: 13,
      lineHeight: 19.5,
      marginTop: 2,
    },
    surface: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.radii.lg,
      borderWidth: 1,
      elevation: 12,
      maxHeight: "92%",
      overflow: "hidden",
      width: "100%",
    },
    title: {
      ...baseText,
      color: theme.colors.ink,
      fontSize: 18,
      fontWeight: "800",
      lineHeight: 27,
    },
    titleBlock: { flex: 1, minWidth: 0 },
  });
}
