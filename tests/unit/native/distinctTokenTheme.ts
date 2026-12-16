/**
 * Color overrides for the native render tests in which every color token that
 * a dropdown row or its slots can take has its own value.
 *
 * The shipped presets share values: `onSolid` equals `surface` in the light
 * themes and `bg` in the dark themes. A test that compares against one of
 * those presets cannot tell the two tokens apart, so a swap of one for the
 * other passes. With these colors, a swap fails.
 *
 * Pass them to `createSharedUiTheme({ colors })`. The module holds plain data,
 * so a test can import it before `resolveNativeStandIns()`.
 */
export const distinctTokenColors = {
  amber: "#a10001",
  amberDeep: "#a10002",
  bg: "#a10003",
  ink: "#a10004",
  muted: "#a10005",
  onSolid: "#a10006",
  primary: "#a10007",
  primaryDeep: "#a10008",
  primarySoft: "#a10009",
  rose: "#a1000a",
  roseDeep: "#a1000b",
  soft: "#a1000c",
  surface: "#a1000d",
} as const;
