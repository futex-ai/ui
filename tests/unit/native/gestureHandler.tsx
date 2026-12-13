/**
 * A stand-in for `react-native-gesture-handler` 2.x in the native render
 * tests. On iOS, `GestureHandlerRootView` is a `View` that takes every prop
 * that it does not use itself (`src/components/GestureHandlerRootView.tsx` of
 * the package).
 */
import { createElement } from "react";
import type { ReactNode } from "react";

import { View } from "./reactNative";

export function GestureHandlerRootView(props: {
  [prop: string]: unknown;
  children?: ReactNode;
}) {
  return createElement(View, props);
}
