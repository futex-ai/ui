/**
 * The focused element as `useFocusRing` reads it on web: the DOM events and
 * the `:focus-visible` match that keep its focus state current. Native focus
 * events carry no such element.
 */
import { Platform } from "./primitives/reactNative";

/** A focus event of either platform, as the hook's `onFocus` receives it. */
export type FocusEventLike = {
  currentTarget?: unknown;
};

type WebFocusEventType = "blur" | "keydown" | "pointerdown";

/** The parts of a focused DOM element that the hook reads. */
export type WebFocusTarget = {
  addEventListener: (
    type: WebFocusEventType,
    listener: () => void,
    options?: { once?: boolean },
  ) => void;
  matches: (selector: string) => boolean;
  removeEventListener: (type: WebFocusEventType, listener: () => void) => void;
};

/** The focused DOM element of a web focus event, or `null` on native. */
export function webFocusTarget(event?: FocusEventLike): WebFocusTarget | null {
  if (Platform.OS !== "web") return null;
  const target = event?.currentTarget as Partial<WebFocusTarget> | undefined;
  return typeof target?.addEventListener === "function" &&
    typeof target.matches === "function" &&
    typeof target.removeEventListener === "function"
    ? (target as WebFocusTarget)
    : null;
}
