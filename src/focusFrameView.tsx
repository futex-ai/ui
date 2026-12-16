/**
 * The view of a focus frame around a text field, which keeps its native focus
 * outline off a view that clips.
 *
 * On iOS, React Native 0.85 rebuilds a view that clips its content when the
 * view gets an outline or a box shadow: it moves the view's children into a
 * new container view, and a focused text field inside loses its keyboard. A
 * frame that spreads `focusRingVariables` gets its outline on focus. So on iOS
 * and Android, when the merged style of the frame clips, the frame keeps its
 * box on an outer view that does not clip: its size, margins, border,
 * background, and outline. An inner view fills the frame and takes the clip,
 * the padding, and the layout of the children, with the corner radii less the
 * border width. On web, and for a style that does not clip, it is one `View`.
 */
import type { ComponentProps } from "react";
import {
  Platform,
  StyleSheet,
  View,
  type ViewStyle,
} from "./primitives/reactNative";

type FocusFrameViewProps = ComponentProps<typeof View>;

/** The style keys that lay out a view's children. They move with the clip. */
const CONTENT_KEYS = new Set([
  "alignContent",
  "alignItems",
  "columnGap",
  "flexDirection",
  "flexWrap",
  "gap",
  "justifyContent",
  "overflow",
  "rowGap",
]);

/** The inner view fills the frame. */
const FILL: ViewStyle = { alignSelf: "stretch", flexGrow: 1, flexShrink: 1 };

/**
 * The native styles of a frame whose merged style clips: `frame` for the
 * outer view and `content` for the inner view. `null` on web and for a style
 * that does not clip.
 */
export function nativeClipSplit(
  style: FocusFrameViewProps["style"],
): { content: ViewStyle; frame: ViewStyle } | null {
  if (Platform.OS === "web") return null;
  const flat: ViewStyle = StyleSheet.flatten(style) ?? {};
  if (flat.overflow === undefined || flat.overflow === "visible") return null;
  const entries = Object.entries(flat);
  let borderWidth = 0;
  for (const [key, value] of entries) {
    if (/^border\w*Width$/.test(key) && typeof value === "number") {
      borderWidth = Math.max(borderWidth, value);
    }
  }
  const frame: ViewStyle = {};
  const content: ViewStyle = { ...FILL };
  for (const [key, value] of entries) {
    if (CONTENT_KEYS.has(key) || key.startsWith("padding")) {
      Object.assign(content, { [key]: value });
      continue;
    }
    Object.assign(frame, { [key]: value });
    if (/^border\w*Radius$/.test(key)) {
      const inner =
        typeof value === "number" ? Math.max(0, value - borderWidth) : value;
      Object.assign(content, { [key]: inner });
    }
  }
  return { content, frame };
}

/**
 * A `View` for a focus frame. Its props go to the outer view. On native, when
 * its style clips, its children sit in the inner view of
 * {@link nativeClipSplit}.
 */
export function FocusFrameView({
  children,
  style,
  ...props
}: FocusFrameViewProps) {
  const clip = nativeClipSplit(style);
  if (!clip) {
    return (
      <View {...props} style={style}>
        {children}
      </View>
    );
  }
  return (
    <View {...props} style={clip.frame}>
      <View style={clip.content}>{children}</View>
    </View>
  );
}
