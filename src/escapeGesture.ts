/**
 * The VoiceOver escape gesture (a two-finger Z) on native.
 *
 * iOS offers the gesture to the focused element and then to each view above
 * it, and React Native runs the `onAccessibilityEscape` of the first view that
 * has one. A native dialog or bottom sheet and the open results of a native
 * combobox join the shared escape-layer stack of `escapeLayer.ts`:
 * - From inside the open results, the gesture closes those results.
 * - From elsewhere in a dialog or sheet, the gesture goes to the top layer:
 *   the most recently opened results or dialog inside it, else the dialog or
 *   sheet itself, as Escape does on web.
 */
import { createContext, useContext, useEffect, useMemo, useRef } from "react";

import { pushEscapeLayer, removeEscapeLayer } from "./escapeLayer";
import type { EscapeLayer } from "./escapeLayer";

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

const EscapeParentContext = createContext<EscapeLayer | undefined>(undefined);

/**
 * Gives the overlays inside a native dialog or sheet its escape layer as
 * their parent, so that they stay above it on the stack.
 */
export const EscapeLayerParent = EscapeParentContext.Provider;

/**
 * Holds an escape layer on the stack while `onEscape` is given, as a child of
 * the nearest {@link EscapeLayerParent}. The layer calls the latest
 * `onEscape`. Returns the layer, for a frame to give its overlays.
 */
export function useEscapeLayer(
  onEscape: (() => void) | undefined,
): EscapeLayer {
  const parent = useContext(EscapeParentContext);
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;
  const layer = useMemo<EscapeLayer>(
    () => ({ onEscape: () => onEscapeRef.current?.(), parent }),
    [parent],
  );
  const active = onEscape !== undefined;
  useEffect(() => {
    if (!active) {
      return;
    }
    pushEscapeLayer(layer);
    return () => removeEscapeLayer(layer);
  }, [active, layer]);
  return layer;
}
