/**
 * Renders the native build of a component in Node and reads the result as
 * VoiceOver on iOS reads it, for the native render tests.
 *
 * `resolveNativeStandIns()` makes each later import load a stand-in from this
 * folder for `react-native`, `@gorhom/bottom-sheet`, and
 * `react-native-gesture-handler`, and the web icons for `lucide-react-native`,
 * which needs `react-native-svg`. A test calls it first and then imports the
 * source module with a dynamic `import()`, as with `resolveWebFirst()` in
 * `../webResolution.ts`. A test file runs `cleanupNative` after each test, so
 * that no root, open overlay, or focused field reaches the next test.
 */
import { registerHooks } from "node:module";

import { act } from "react";
import type { ReactElement } from "react";
import { createRoot } from "test-renderer";
import type { Root, TestInstance, TestNode } from "test-renderer";

import { resetSheetCloseRequests } from "./gorhomBottomSheet";
import { resetAccessibilityCalls, resetTextInputFocus } from "./reactNative";

const standIns: Record<string, string> = {
  "@gorhom/bottom-sheet": new URL("./gorhomBottomSheet.tsx", import.meta.url)
    .href,
  "react-native": new URL("./reactNative.tsx", import.meta.url).href,
  "react-native-gesture-handler": new URL(
    "./gestureHandler.tsx",
    import.meta.url,
  ).href,
};

/** Makes each later import of a native package load its stand-in. */
export function resolveNativeStandIns(): void {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "lucide-react-native") {
        return nextResolve("lucide-react", context);
      }
      return nextResolve(standIns[specifier] ?? specifier, context);
    },
  });
}

// React's `act` warns unless the environment says that it runs tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

export type NativeRender = {
  readonly container: TestInstance;
  rerender(element: ReactElement): Promise<void>;
};

/** The roots that the current test rendered. */
const roots: Root[] = [];

/**
 * Unmounts each root and clears the records of the stand-ins. An overlay that
 * unmounts leaves the escape-layer stack, which is module state.
 */
export async function cleanupNative(): Promise<void> {
  await act(async () => {
    for (const root of roots.splice(0)) {
      root.unmount();
    }
  });
  resetAccessibilityCalls();
  resetSheetCloseRequests();
  resetTextInputFocus();
}

/** Renders `element`, with React Native's rule that text needs a `Text`. */
export async function renderNative(
  element: ReactElement,
): Promise<NativeRender> {
  const root = createRoot({ textComponentTypes: ["Text"] });
  roots.push(root);
  await act(async () => root.render(element));
  return {
    get container() {
      return root.container;
    },
    rerender: (next) => act(async () => root.render(next)),
  };
}

/** Runs a handler that the code under test passed, as React runs an event. */
export async function fire(
  handler: unknown,
  ...args: unknown[]
): Promise<void> {
  if (typeof handler !== "function") {
    throw new TypeError(`expected a handler, got ${typeof handler}`);
  }
  await act(async () => {
    handler(...args);
  });
}

/** An item that VoiceOver reaches: its name and, when it has one, its role. */
export type AccessibilityItem = { name: string; role?: string };

function hidden(node: TestInstance): boolean {
  return (
    node.props.accessibilityElementsHidden === true ||
    node.props["aria-hidden"] === true
  );
}

/**
 * The accessibility elements of a tree in VoiceOver's order, as iOS builds
 * them from React Native views:
 * - A view with `accessibilityElementsHidden` or `aria-hidden` hides itself
 *   and every view inside it.
 * - A view with `accessible` is one element. VoiceOver does not enter it, so
 *   the views inside it are no elements of their own.
 * - Every other view holds the elements of its children.
 */
export function accessibilityElements(node: TestInstance): TestInstance[] {
  if (hidden(node)) {
    return [];
  }
  if (node.props.accessible === true) {
    return [node];
  }
  return node.children.flatMap((child) =>
    typeof child === "string" ? [] : accessibilityElements(child),
  );
}

function textOf(node: TestNode): string {
  if (typeof node === "string") {
    return node;
  }
  return hidden(node) ? "" : node.children.map(textOf).join("");
}

/**
 * What VoiceOver reads for an element: its label, else the text inside it,
 * else the placeholder of an empty text field.
 */
export function describeElement(node: TestInstance): AccessibilityItem {
  const label = node.props.accessibilityLabel ?? node.props["aria-label"];
  const text = textOf(node).trim();
  const placeholder = node.props.placeholder;
  const name =
    typeof label === "string"
      ? label
      : text === "" && typeof placeholder === "string"
        ? placeholder
        : text;
  const role = node.props.accessibilityRole ?? node.props.role;
  return typeof role === "string" ? { name, role } : { name };
}

export function accessibilityItems(root: TestInstance): AccessibilityItem[] {
  return accessibilityElements(root).map(describeElement);
}

/**
 * The one open `Modal`. While a modal is open, VoiceOver reads only the views
 * inside it, so a test of a sheet reads the items of this node.
 */
export function openModal(root: TestInstance): TestInstance {
  const modals = root.queryAll((node) => node.type === "Modal");
  if (modals.length !== 1) {
    throw new Error(`expected one open Modal, found ${modals.length}`);
  }
  return modals[0];
}

/** The one accessibility element that VoiceOver reads as `name`. */
export function elementNamed(root: TestInstance, name: string): TestInstance {
  const found = accessibilityElements(root).filter(
    (node) => describeElement(node).name === name,
  );
  if (found.length !== 1) {
    throw new Error(
      `expected one element named "${name}", found ${found.length}`,
    );
  }
  return found[0];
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
