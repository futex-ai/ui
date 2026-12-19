import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import test from "node:test";

/**
 * Decision 7 of `plans/pure-react-dom-backend.md`: the vendored types in
 * `src/primitives/types` are copied from React Native's so "a native
 * consumer's RN-typed `style` still flows into a component prop typed with
 * ours". That is an assignability contract, and trimming a union or a member
 * breaks it silently — `npm run typecheck` cannot see it, because the library's
 * own code never mixes the two type worlds.
 *
 * So this compiles a probe that does mix them, against the real `react-native`
 * declarations, and fails if any assignment stops working. Both directions
 * matter: a value flows RN → ours, while a *callback* flows ours → RN's,
 * because handler props are contravariant in their parameter (a consumer's
 * `(e: RNLayoutChangeEvent) => void` has to satisfy our `onLayout`).
 *
 * The probe is written under `node_modules` so the bare `react-native`
 * specifier and the relative `src` one both resolve the way they do in the
 * repo, and is removed afterwards. It resolves `.web` files first, as the
 * published declarations do, because every consumer, a native one included,
 * reads those declarations.
 */
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const probeRoot = join(repoRoot, "node_modules", ".firna-type-probe");
const tsc = join(repoRoot, "node_modules", "typescript", "bin", "tsc");

const PROBE = `import type { ComponentProps, RefObject } from "react";
import type {
  GestureResponderEvent as RNGestureResponderEvent,
  LayoutChangeEvent as RNLayoutChangeEvent,
  NativeScrollEvent as RNNativeScrollEvent,
  NativeSyntheticEvent as RNNativeSyntheticEvent,
  ScrollView as RNScrollView,
  StyleProp as RNStyleProp,
  TextInputContentSizeChangeEventData as RNTextInputContentSizeChangeEventData,
  TextInputProps as RNTextInputProps,
  TextProps as RNTextProps,
  TextStyle as RNTextStyle,
  ViewProps as RNViewProps,
  ViewStyle as RNViewStyle,
} from "react-native";
import type {
  GestureResponderEvent,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleProp,
  TextInputContentSizeChangeEventData,
  TextInputProps,
  TextProps,
  TextStyle,
  ViewProps,
  ViewStyle,
} from "../../src/primitives/types";
import type { DropdownList } from "../../src/dropdown/DropdownList";

// A React Native style, prop bag, or event flows into one of ours.
declare const rnViewStyle: RNViewStyle;
declare const rnTextStyle: RNTextStyle;
declare const rnStyleProp: RNStyleProp<RNViewStyle>;
declare const rnViewProps: RNViewProps;
declare const rnTextProps: RNTextProps;
declare const rnTextInputProps: RNTextInputProps;
declare const rnLayoutEvent: RNLayoutChangeEvent;
export const viewStyle: ViewStyle = rnViewStyle;
export const textStyle: TextStyle = rnTextStyle;
export const styleProp: StyleProp<ViewStyle> = rnStyleProp;
export const viewProps: ViewProps = rnViewProps;
export const textProps: TextProps = rnTextProps;
export const textInputProps: TextInputProps = rnTextInputProps;
export const layoutEvent: LayoutChangeEvent = rnLayoutEvent;

// A ref that a native consumer types with React Native's scroll view fits the
// list ref of a dropdown list.
declare const rnScrollViewRef: RefObject<RNScrollView | null>;
export const listRef: ComponentProps<typeof DropdownList>["listRef"] =
  rnScrollViewRef;

// One of our events flows back into a React Native typed slot.
declare const ourLayoutEvent: LayoutChangeEvent;
declare const ourGestureEvent: GestureResponderEvent;
declare const ourScrollEvent: NativeSyntheticEvent<NativeScrollEvent>;
export const rnLayout: RNLayoutChangeEvent = ourLayoutEvent;
export const rnGesture: RNGestureResponderEvent = ourGestureEvent;
export const rnScroll: RNNativeSyntheticEvent<RNNativeScrollEvent> =
  ourScrollEvent;

// A handler a consumer already typed with React Native's events satisfies the
// matching prop of ours (parameter contravariance).
declare function takesOnLayout(handler: (event: LayoutChangeEvent) => void): void;
declare function takesOnPress(handler: (event: GestureResponderEvent) => void): void;
declare function takesOnContentSize(
  handler: (
    event: NativeSyntheticEvent<TextInputContentSizeChangeEventData>,
  ) => void,
): void;
declare const rnOnLayout: (event: RNLayoutChangeEvent) => void;
declare const rnOnPress: (event: RNGestureResponderEvent) => void;
declare const rnOnContentSize: (
  event: RNNativeSyntheticEvent<RNTextInputContentSizeChangeEventData>,
) => void;
takesOnLayout(rnOnLayout);
takesOnPress(rnOnPress);
takesOnContentSize(rnOnContentSize);
`;

/**
 * A dropdown row slot keeps the call form of the releases before its state
 * gained \`inverted\`: a caller may call a slot function with the color alone,
 * and a function written for the color alone still fits the slot.
 */
const SLOT_PROBE = `import type { DropdownRowSlot } from "../../src/dropdown/DropdownList";

declare const slotFunction: Extract<DropdownRowSlot, (state: never) => unknown>;
slotFunction({ color: "#000000" });
export const colorOnlySlot: DropdownRowSlot = ({ color }: { color: string }) =>
  color;
`;

const PROBE_TSCONFIG = {
  compilerOptions: {
    jsx: "react-jsx",
    lib: ["DOM", "ES2024"],
    module: "ESNext",
    moduleResolution: "Bundler",
    moduleSuffixes: [".web", ""],
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    target: "ES2022",
    types: [],
  },
  include: ["probe.ts"],
};

/** Compiles `source` as the probe and returns the compiler output, or null. */
function probeErrors(source: string): string | null {
  rmSync(probeRoot, { force: true, recursive: true });
  mkdirSync(probeRoot, { recursive: true });
  try {
    writeFileSync(join(probeRoot, "probe.ts"), source);
    writeFileSync(
      join(probeRoot, "tsconfig.json"),
      JSON.stringify(PROBE_TSCONFIG),
    );
    execFileSync(process.execPath, [tsc, "--project", probeRoot], {
      encoding: "utf8",
      stdio: "pipe",
    });
    return null;
  } catch (error) {
    const result = error as { stdout?: string; stderr?: string };
    return `${result.stdout ?? ""}${result.stderr ?? ""}`;
  } finally {
    rmSync(probeRoot, { force: true, recursive: true });
  }
}

test("the vendored types stay assignable from react-native's", () => {
  if (!existsSync(join(repoRoot, "node_modules", "react-native"))) {
    // The compat contract is about native consumers; without React Native's
    // own declarations on disk there is nothing to compare against.
    console.log("skipped: react-native is not installed");
    return;
  }
  const output = probeErrors(PROBE);
  assert.equal(
    output,
    null,
    `A vendored type diverged from react-native's. Widen ours — never narrow a union or drop a member React Native declares:\n${output}`,
  );
});

test("a dropdown row slot still takes a call with the color alone", () => {
  const output = probeErrors(SLOT_PROBE);
  assert.equal(output, null, `A row slot call form broke:\n${output}`);
});
