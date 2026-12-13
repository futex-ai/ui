/**
 * The VoiceOver escape gesture (a two-finger Z) on native.
 *
 * iOS offers the gesture to the focused element and then to each view above
 * it, and React Native runs the `onAccessibilityEscape` of the first view that
 * has one. A native frame or overlay joins the shared escape-layer stack of
 * `escapeLayer.ts` while it is open, and a frame's handler sends the gesture to
 * the top layer. So the most recently opened overlay closes first, as Escape
 * does on web, wherever VoiceOver focus is in the frame.
 */
import { useEffect, useRef } from "react";

import { pushEscapeLayer, removeEscapeLayer } from "./escapeLayer";

/** Props for a native view that takes the escape gesture. */
export type EscapeGestureProps = {
  collapsable: false;
  onAccessibilityEscape?: () => void;
};

/**
 * Props for a native view that takes the escape gesture with `onEscape`.
 *
 * Fabric removes a view that only lays out its children, or mounts it as a
 * leaf beside them, and iOS then never offers the gesture to it. So the view
 * stays a container with `collapsable: false`. It stays one also while there
 * is no handler, because a view that Fabric starts or stops keeping moves its
 * children, and a text field that moves loses its focus.
 */
export function escapeGestureProps(
  onEscape: (() => void) | undefined,
): EscapeGestureProps {
  return onEscape === undefined
    ? { collapsable: false }
    : { collapsable: false, onAccessibilityEscape: onEscape };
}

/**
 * Holds an escape layer on the stack while `onEscape` is given, so that the
 * escape gesture of a frame reaches the most recently opened overlay first.
 * The layer calls the latest `onEscape`.
 */
export function useEscapeLayer(onEscape: (() => void) | undefined): void {
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;
  const active = onEscape !== undefined;
  useEffect(() => {
    if (!active) {
      return;
    }
    const layer = { onEscape: () => onEscapeRef.current?.() };
    pushEscapeLayer(layer);
    return () => removeEscapeLayer(layer);
  }, [active]);
}
