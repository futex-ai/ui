/**
 * Shared prop contract for the modal frame. Both platform implementations
 * (`WebModalFrame.web.tsx` for React Native Web, `WebModalFrame.tsx` for native
 * iOS/Android) implement `WebModalFrameProps`, so the caller seam is identical on
 * every platform. Mirrors the date module's `types.ts` convention.
 */
import type { ReactNode, RefObject } from "react";
import type {
  StyleProp,
  TextStyle,
  ViewStyle,
} from "../primitives/reactNative";

import type { FocusIndicator } from "../focusRing";

import type {
  WebModalInitialFocus,
  WebModalPlacement,
  WebModalSize,
} from "./webModalModel";

/** Minimal focusable handle for `initialFocusRef` (web focus management only). */
export type Focusable = { focus?: () => void };

export type WebModalFrameProps = {
  /**
   * Accessible name of the dialog when it should differ from the visible
   * `title`. Defaults to the title, which then names the dialog.
   */
  accessibilityLabel?: string;
  /**
   * Native `bottom-sheet` placement: screen-reader name of the dimmed area
   * behind the sheet, a button that closes it while the frame is dismissible.
   * Default `"Close"`. The web backdrop and the native centered backdrop stay
   * out of the accessibility tree.
   */
  backdropLabel?: string;
  body?: ReactNode;
  children?: ReactNode;
  closeDisabled?: boolean;
  closeLabel?: string;
  /**
   * How the close button shows keyboard focus: the shared `ring` glow, the
   * browser's `outline`, or `none` for no focus styling at all, which leaves
   * the caller to show focus some other way (WCAG 2.1 — 2.4.7 Focus Visible,
   * AA). Defaults to the theme's `focusIndicator`.
   */
  focusIndicator?: FocusIndicator;
  /**
   * Whether Escape, a backdrop press, Android back, and the VoiceOver escape
   * gesture close the frame. The close button still does. Default `true`.
   */
  dismissible?: boolean;
  /**
   * Controls drawn in the header row, directly before the close button, such
   * as a `WebModalHeaderButton` that expands the dialog. They come before the
   * close button in Tab order. Without the close button they end the row.
   * They are caller controls, so the default initial focus lands on the first
   * of them; pass `initialFocusRef` to start in the body instead.
   */
  headerActions?: ReactNode;
  footer?: ReactNode;
  bodyStyle?: StyleProp<ViewStyle>;
  footerStyle?: StyleProp<ViewStyle>;
  headerStyle?: StyleProp<ViewStyle>;
  /**
   * Web-only: where focus lands when the modal opens. `control` (default)
   * focuses the entry control: `initialFocusRef`, else the first focusable
   * control the caller rendered. `surface` focuses the dialog surface
   * itself, so no control shows a focus ring on open, and screen readers
   * still announce the dialog. The first Tab from the surface goes to the
   * entry control, and Shift+Tab goes to the last control. Ignored on
   * native, which has no tab order.
   */
  initialFocus?: WebModalInitialFocus;
  /**
   * Web-only: the entry control, overriding the default — the first focusable
   * control other than the close button. Focus lands on it when the modal
   * opens, or on the first Tab when `initialFocus` is `surface`. Point it at
   * the safe action on
   * a destructive confirmation, where the default would land on the
   * destructive one. Ignored on native, which has no tab order.
   */
  initialFocusRef?: RefObject<Focusable | null>;
  onClose: () => void;
  /** `center` (default) or `bottom-sheet` (pinned full-width to the bottom). */
  placement?: WebModalPlacement;
  scroll?: boolean;
  showCloseButton?: boolean;
  size?: WebModalSize;
  subtitleStyle?: StyleProp<TextStyle>;
  surfaceStyle?: StyleProp<ViewStyle>;
  /** Header subtitle; a node so callers can embed inline links. */
  subtitle?: ReactNode;
  /** Test identifier forwarded to the root element (`data-testid` on web). */
  testID?: string;
  title: string;
  titleStyle?: StyleProp<TextStyle>;
  visible?: boolean;
};
