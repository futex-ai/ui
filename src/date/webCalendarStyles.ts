/** Shared styles for the calendar grid and the web popover frame. */
import { StyleSheet } from "../primitives/reactNative";

import type { SharedUiTheme } from "../theme";
import { TOUCH_TARGET_SIZE } from "../touchSurface";

/**
 * How the calendar takes its width:
 * - `compact`: fixed 34px day cells, for the web popover.
 * - `fill`: seven equal columns over the width of the container, with 44px
 *   rows and larger text, for the native sheet.
 */
export type CalendarLayout = "compact" | "fill";

const layoutMetrics = {
  compact: {
    cell: { height: 34, width: 34 },
    cellSlot: {},
    dayFontSize: 13,
    navSize: 26,
    titleFontSize: 14,
    weekday: { fontSize: 10, width: 34 },
    yearCell: { height: 38, width: 72 },
    // Fixed to the day grid's intrinsic width (7 × 34) so the three 72px cells
    // are evenly spaced in any container, not only inside the web popover whose
    // 280px frame happens to give `space-between` room.
    yearGrid: { width: 238 },
  },
  fill: {
    cell: { height: TOUCH_TARGET_SIZE },
    cellSlot: { flex: 1 },
    dayFontSize: 16,
    navSize: 36,
    titleFontSize: 17,
    weekday: { flex: 1, fontSize: 12 },
    yearCell: { flex: 1, height: 48 },
    yearGrid: {},
  },
} as const;

export function createWebCalendarStyles(
  theme: SharedUiTheme,
  layout: CalendarLayout = "compact",
) {
  const metrics = layoutMetrics[layout];
  const baseText = { fontFamily: theme.fonts.sans } as const;
  return StyleSheet.create({
    cell: {
      ...metrics.cell,
      alignItems: "center",
      justifyContent: "center",
    },
    cellHover: {
      backgroundColor: theme.colors.soft,
      borderRadius: theme.radii.md,
    },
    // The column of a day. The button inside stretches to its width.
    cellSlot: metrics.cellSlot,
    cellMuted: { color: theme.colors.faint },
    cellRadius: { borderRadius: theme.radii.md },
    cellSelected: {
      backgroundColor: theme.colors.primary,
      borderRadius: theme.radii.md,
    },
    cellText: {
      ...baseText,
      color: theme.colors.ink,
      fontSize: metrics.dayFontSize,
    },
    cellTextSelected: { color: theme.colors.onSolid, fontWeight: "700" },
    cellToday: {
      borderColor: theme.colors.primary,
      borderRadius: theme.radii.md,
      borderWidth: 1,
    },
    dow: {
      // The small weekday headers need a darker token to clear 4.5:1 (WCAG 2.1 1.4.3).
      ...baseText,
      ...metrics.weekday,
      color: theme.colors.ink2,
      fontWeight: "700",
      textAlign: "center",
    },
    dowRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 2,
    },
    foot: {
      // 11px footnote text uses the darker `ink2` to clear 4.5:1 (WCAG 2.1 1.4.3).
      ...baseText,
      color: theme.colors.ink2,
      fontSize: 11,
      marginTop: 8,
      textAlign: "center",
    },
    head: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    nav: {
      // The chevron is an interactive control, so its resting edge uses the
      // `controlBorder` token (soft translucent-ink edge), not decorative `border`.
      alignItems: "center",
      borderColor: theme.colors.controlBorder,
      borderRadius: theme.radii.sm,
      borderWidth: 1,
      height: metrics.navSize,
      justifyContent: "center",
      width: metrics.navSize,
    },
    // DropdownPortal supplies the first 6px of inset plus the surface chrome.
    // The body shrinks with a clamped surface so its month scroller takes over.
    portalBody: { flexShrink: 1, padding: 6 },
    title: {
      ...baseText,
      color: theme.colors.ink,
      fontSize: metrics.titleFontSize,
      fontWeight: "700",
    },
    titleButton: {
      alignItems: "center",
      borderRadius: theme.radii.sm,
      justifyContent: "center",
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    titleButtonHover: { backgroundColor: theme.colors.soft },
    week: { flexDirection: "row", justifyContent: "space-between" },
    yearCell: {
      ...metrics.yearCell,
      alignItems: "center",
      borderRadius: theme.radii.md,
      justifyContent: "center",
    },
    yearCellHover: { backgroundColor: theme.colors.soft },
    yearCellSelected: { backgroundColor: theme.colors.primary },
    yearGrid: { ...metrics.yearGrid, marginTop: 4 },
    yearRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    yearText: {
      ...baseText,
      color: theme.colors.ink,
      fontSize: metrics.dayFontSize,
    },
    yearTextSelected: { color: theme.colors.onSolid, fontWeight: "700" },
  });
}

export type WebCalendarStyles = ReturnType<typeof createWebCalendarStyles>;
