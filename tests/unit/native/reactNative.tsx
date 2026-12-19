/**
 * A stand-in for `react-native` in the native render tests.
 *
 * Node cannot load React Native. After `resolveNativeStandIns()`
 * (`nativeRender.ts`), an import of `react-native` loads this module. It
 * exports every name of the platform seam (`src/primitives/reactNative.ts`).
 * A host component renders as an element of its own name, such as `View`, that
 * keeps every prop, so a test reads what the code under test passed and calls
 * its handlers.
 *
 * The composite components keep the accessibility defaults of React Native
 * 0.85, so the test tree holds the accessibility elements that iOS shows:
 * - `Text` and `TextInput` are accessible unless `accessible={false}`
 *   (`Libraries/Text/Text.js:145-146`,
 *   `Libraries/Components/TextInput/TextInput.js:583`).
 * - `Pressable` is accessible and focusable unless told otherwise
 *   (`Libraries/Components/Pressable/Pressable.js:252-258`). It keeps `onPress`
 *   on its view, so a test presses it by calling that prop.
 * - `Modal` renders its children only while `visible`.
 * - `TextInput` keeps React Native's focus rules: one field has focus at a
 *   time, `focus()` on that field does nothing, and a move of focus fires the
 *   old field's `onBlur` and the new field's `onFocus`
 *   (`Libraries/Components/TextInput/TextInputState.js`).
 */
import { createElement, useEffect, useImperativeHandle, useRef } from "react";
import type { ReactNode, Ref } from "react";

import { flattenStyle } from "../../../src/primitives/dom/resolveStyle";

type HostProps = { [prop: string]: unknown; children?: ReactNode };

/** The state that a `Pressable` gives a function `style` or `children`. */
const IDLE_PRESS_STATE = { focused: false, hovered: false, pressed: false };

export const FlatList = "FlatList";
export const Image = "Image";
export const InputAccessoryView = "InputAccessoryView";
export const KeyboardAvoidingView = "KeyboardAvoidingView";
export const View = "View";

/** The ref handle of the stand-in `ScrollView`: its scroll methods do nothing. */
const scrollHandle = {
  flashScrollIndicators: () => undefined,
  getScrollableNode: () => null,
  scrollTo: () => undefined,
  scrollToEnd: () => undefined,
};

export function ScrollView({
  ref,
  ...props
}: HostProps & { ref?: Ref<typeof scrollHandle> }) {
  useImperativeHandle(ref, () => scrollHandle, []);
  return createElement("ScrollView", props);
}

export function Text({ accessible, ...props }: HostProps) {
  return createElement("Text", { ...props, accessible: accessible !== false });
}

/** The field that has focus. React Native keeps one at a time. */
let focusedField: TextInputHandle | null = null;

/** A focus or blur event of the stand-in `TextInput`. */
const FIELD_EVENT = { nativeEvent: {} };

function call(handler: unknown): void {
  if (typeof handler === "function") {
    handler(FIELD_EVENT);
  }
}

/** The ref handle of the stand-in `TextInput`, one for each mounted field. */
export class TextInputHandle {
  /** The latest props that the code under test gave the field. */
  props: HostProps;

  constructor(props: HostProps) {
    this.props = props;
  }

  blur(): void {
    if (focusedField === this) {
      focusedField = null;
      call(this.props.onBlur);
    }
  }

  focus(): void {
    if (focusedField === this) {
      return;
    }
    focusedField?.blur();
    focusedField = this;
    call(this.props.onFocus);
  }

  isFocused(): boolean {
    return focusedField === this;
  }
}

/** The field that has focus, or `null`. */
export function focusedTextInput(): TextInputHandle | null {
  return focusedField;
}

/** Leaves no field with focus, for the next test. */
export function resetTextInputFocus(): void {
  focusedField = null;
}

export function TextInput({
  accessible,
  ref,
  ...props
}: HostProps & { ref?: Ref<TextInputHandle> }) {
  const handle = useRef<TextInputHandle | null>(null);
  handle.current ??= new TextInputHandle(props);
  const field = handle.current;
  field.props = props;
  useImperativeHandle(ref, () => field, [field]);
  useEffect(
    () => () => {
      if (focusedField === field) {
        focusedField = null;
      }
    },
    [field],
  );
  return createElement("TextInput", {
    ...props,
    accessible: accessible !== false,
  });
}

type PressState = typeof IDLE_PRESS_STATE;

type PressableProps = Omit<HostProps, "children"> & {
  children?: ReactNode | ((state: PressState) => ReactNode);
};

export function Pressable({
  accessible,
  children,
  focusable,
  style,
  ...props
}: PressableProps) {
  return createElement(
    "View",
    {
      ...props,
      accessible: accessible !== false,
      focusable: focusable !== false,
      style: typeof style === "function" ? style(IDLE_PRESS_STATE) : style,
    },
    typeof children === "function" ? children(IDLE_PRESS_STATE) : children,
  );
}

export function Modal({ children, visible = true, ...props }: HostProps) {
  return visible ? createElement("Modal", props, children) : null;
}

/** One `AccessibilityInfo` call that a test reads back. */
export type AccessibilityCall =
  | { kind: "announce"; message: string }
  | { eventType: string; kind: "event"; target: unknown };

/** Every `AccessibilityInfo` call since the last {@link resetAccessibilityCalls}. */
export const accessibilityCalls: AccessibilityCall[] = [];

export function resetAccessibilityCalls(): void {
  accessibilityCalls.length = 0;
}

const subscription = { remove: () => undefined };

export const AccessibilityInfo = {
  addEventListener: () => subscription,
  announceForAccessibility: (message: string) => {
    accessibilityCalls.push({ kind: "announce", message });
  },
  isReduceMotionEnabled: async () => false,
  isScreenReaderEnabled: async () => false,
  sendAccessibilityEvent: (target: unknown, eventType: string) => {
    accessibilityCalls.push({ eventType, kind: "event", target });
  },
  setAccessibilityFocus: () => undefined,
};

class AnimatedValue {
  private value: number;

  constructor(value: number) {
    this.value = value;
  }

  interpolate() {
    return this;
  }
  setValue(value: number) {
    this.value = value;
  }
  stopAnimation(callback?: (value: number) => void) {
    callback?.(this.value);
  }
}

const finishedAnimation = {
  start: (callback?: (result: { finished: boolean }) => void) =>
    callback?.({ finished: true }),
  stop: () => undefined,
};

export const Animated = {
  Text,
  Value: AnimatedValue,
  View,
  createAnimatedComponent: <T,>(component: T) => component,
  event: () => () => undefined,
  loop: () => finishedAnimation,
  parallel: () => finishedAnimation,
  sequence: () => finishedAnimation,
  spring: () => finishedAnimation,
  timing: () => finishedAnimation,
};

const linear = (value: number) => value;

export const Easing = {
  bezier: () => linear,
  cubic: linear,
  ease: linear,
  in: (easing: (value: number) => number) => easing,
  inOut: (easing: (value: number) => number) => easing,
  linear,
  out: (easing: (value: number) => number) => easing,
  quad: linear,
};

export const Keyboard = {
  addListener: () => subscription,
  dismiss: () => undefined,
};

export const PanResponder = {
  create: () => ({ panHandlers: {} }),
};

export const Platform = {
  OS: "ios",
  Version: "18.0",
  select: <T,>(spec: { default?: T; ios?: T; native?: T }) =>
    spec.ios ?? spec.native ?? spec.default,
};

const absoluteFill = {
  bottom: 0,
  left: 0,
  position: "absolute",
  right: 0,
  top: 0,
};

/**
 * Merges a style value into one object, as React Native's `flatten` does: an
 * array merges in order, and a falsy entry adds nothing.
 */
function flattenStyle(style: unknown): Record<string, unknown> | undefined {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flattenStyle));
  }
  return typeof style === "object" && style !== null ? { ...style } : undefined;
}

export const StyleSheet = {
  absoluteFill,
  absoluteFillObject: absoluteFill,
  compose: <T,>(first: T, second: T) => [first, second],
  create: <T,>(styles: T) => styles,
  // The library's own merge, which drops falsy entries and lets later entries
  // win, as React Native's `StyleSheet.flatten` does.
  flatten: flattenStyle,
  hairlineWidth: 1,
};

/** An iPhone-sized window: 390 by 844 points. */
export function useWindowDimensions() {
  return { fontScale: 1, height: 844, scale: 3, width: 390 };
}
