/**
 * The gestures of the native render tests: where a tap lands, and which view
 * takes the VoiceOver escape gesture. They model the device rules that a Node
 * render cannot run, and they read the tree of `renderNative()`.
 */
import type { TestInstance } from "test-renderer";

import { fire } from "./nativeRender";

function flatStyle(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flatStyle));
  }
  return typeof style === "object" && style !== null ? { ...style } : {};
}

function fillsParent(node: TestInstance): boolean {
  const style = flatStyle(node.props.style);
  return (
    style.position === "absolute" &&
    [style.top, style.right, style.bottom, style.left].every(
      (edge) => edge === 0,
    )
  );
}

function holds(node: TestInstance, element: TestInstance): boolean {
  for (let at: TestInstance | null = element; at !== null; at = at.parent) {
    if (at === node) {
      return true;
    }
  }
  return false;
}

/**
 * The view that a tap in the middle of `element` hits, by React Native's hit
 * test: a view tests its children topmost first, a higher `zIndex` first and
 * then the later sibling, and `pointerEvents` lets the view or its children
 * through. A child is under the tap when it holds `element` or fills its
 * parent.
 */
function hitView(
  node: TestInstance,
  element: TestInstance,
): TestInstance | null {
  const pointerEvents =
    node.props.pointerEvents ?? flatStyle(node.props.style).pointerEvents;
  if (pointerEvents === "none") {
    return null;
  }
  if (pointerEvents !== "box-only" && node !== element) {
    const children = node.children
      .filter((child): child is TestInstance => typeof child !== "string")
      .map((child, index) => ({
        child,
        index,
        z: Number(flatStyle(child.props.style).zIndex ?? 0),
      }))
      .sort((a, b) => b.z - a.z || b.index - a.index);
    for (const { child } of children) {
      if (holds(child, element) || fillsParent(child)) {
        const hit = hitView(child, element);
        if (hit !== null) {
          return hit;
        }
      }
    }
  }
  return pointerEvents === "box-none" ? null : node;
}

/**
 * The view that takes a tap in the middle of `element`: the hit view, or the
 * first view above it with a press handler, as React Native's responder
 * system finds it. A `TextInput` takes its own taps.
 */
export function tapOn(
  root: TestInstance,
  element: TestInstance,
): TestInstance | null {
  for (let at = hitView(root, element); at !== null; at = at.parent) {
    if (typeof at.props.onPress === "function" || at.type === "TextInput") {
      return at;
    }
  }
  return null;
}

/**
 * The view that takes the VoiceOver escape gesture (a two-finger Z) with focus
 * on `element`. iOS asks the focused element to escape, then each view above
 * it in turn, and React Native handles it in the first view with
 * `onAccessibilityEscape`. Returns `null` when no view handles it.
 */
export function escapeHandlerFor(element: TestInstance): TestInstance | null {
  for (
    let node: TestInstance | null = element;
    node !== null;
    node = node.parent
  ) {
    if (typeof node.props.onAccessibilityEscape === "function") {
      return node;
    }
  }
  return null;
}

/** Performs the escape gesture on `element`. Returns whether a view took it. */
export async function escapeFrom(element: TestInstance): Promise<boolean> {
  const handler = escapeHandlerFor(element);
  if (handler === null) {
    return false;
  }
  await fire(handler.props.onAccessibilityEscape);
  return true;
}
