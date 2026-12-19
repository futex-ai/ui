# The web focus glow measures below 3:1

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-16, from the branch `calummoore/native-focus-glow`, review round 1, a problem outside the scope.
- **Location:** `docs/accessibility-manual-checklist.md:57-61`, `docs/protocol/shared-ui-theming.md:21-26`, `src/focusRingCss.ts:8` (`DEFAULT_FOCUS_RING_ALPHA`), `src/primitives/webStylesheet.ts:174` (the focus color of the web rules) and `:184-185` (the glow rules), and the tests that hold the glow color: `tests/browser/focusRingHelpers.ts:5` (`DEFAULT_GLOW`), `tests/browser/button-states.spec.ts:159`, `tests/unit/focusRingCss.test.ts`, and `tests/unit/webFocusRing.test.ts`. Also the statements that the default glow measures below 3:1, which options B and C make false: `docs/protocol/shared-ui-theming.md:129-135` (the native exception and its decision), `docs/focus-indicators.md:92-95`, `src/theme.tsx:129-132` (the `focusOutline` doc), `src/focusRing.ts:62-67` (the `color` doc of the hook), and `src/switch/Switch.tsx:82-87`. And the native glow color of the tests, `GLOW` at `tests/unit/native/focusMarks.ts:10`.
- **Reason:** The web glow and the checklist line are the same on `origin/main`, and the branch that found the problem keeps the web unchanged.

- **Terms:**
  - **Web focus glow:** the focus mark of the `ring` indicator on web: a solid 4px `box-shadow` ring in the theme's `colors.primary` at alpha 0.35, which the stylesheet paints from `:focus-visible`.
  - **Preset:** one of the four themes that Firna ships: the default and Juno themes, and their dark forms.
- **Background:** The manual accessibility checklist asks that "state indicators and focus rings" reach 3:1 or more in the default and Juno themes (WCAG 2.1, 1.4.11). It names one exception, the resting `controlBorder` edge, and says that the focus rings still clear 3:1. The theming protocol says that focus rings use the active theme `primary` color, which the provider serializes at alpha 0.35. On iOS and Android, the default focus outline takes the same color, from the same default alpha (`src/focusRing.ts:177-183`, `src/focusRingCss.ts:8`). On 2026-12-16 the user kept that default. The theming protocol records it as an exception to the 3:1 rule of the presets, in its section "Native Focus Outline". An app that needs 3:1 on native sets the theme key `focusOutline`.
- **Problem:**
  - Blended over `surface`, the web glow measures 1.60:1 in the light default theme, 1.63:1 in light Juno, 1.87:1 in the dark default theme, and 1.84:1 in dark Juno. Over `bg`, `bg2`, `soft`, and `primarySoft`, the range is 1.54:1 to 1.89:1.
  - To measure: blend the `primary` channels at alpha 0.35 over the surface channels, with no rounding to 8-bit values. Then take the WCAG 2.1 contrast ratio of the blend against the surface. Every number in this item uses this method.
- **Impact if no action:** The checklist states a pass that the glow does not reach, so a manual audit that trusts it misses a weak focus mark.
- **Root question:** What contrast must the web focus glow have, and what must the checklist say about it?
- **Options:**
  - **A.** Keep the glow. Record it as a second exception in the checklist and in the theming protocol: a deliberate soft mark, as for `controlBorder`. Effort: Small.
  - **B.** Raise the default glow alpha to the lowest value that clears 3:1 in all four presets. Light Accounting needs 0.81 on `primarySoft`, so the glow becomes an almost solid line on every control. The tests that hold the glow color and the browser test baselines change. The native default outline takes the same alpha, so B also changes the native default that the user kept on 2026-12-16, unless B keeps alpha 0.35 for the native outline. With the native change, the native exception and its decision in the protocol, the guide, the `focusOutline` doc, the `color` doc of the hook, the `Switch` comment, and `GLOW` change too. Effort: Small.
  - **C.** Change the shape of the mark: a solid 2px ring in `primary`, which clears 3:1 on every standard surface, with the soft glow outside it. Change the glow rules at `src/primitives/webStylesheet.ts:184-185`. Cost: a new look for every focused control, and new expectations in the tests that hold the glow color and in the browser test baselines. The `color` doc of the hook and the `Switch` comment describe the soft web mark, so both change. Effort: Medium.
- **Left out:** A stronger glow for the dark presets only: the light presets measure lower than the dark ones.
- **Wider fix:** None. No test checks a focus pair today: `tests/unit/darkTheme.test.ts` checks documented pairs of the dark presets only, at `:64-67` and `:120`. Options B and C each add a contrast case for the focus pair of all four presets, which guards the new mark. A records an exception and adds no case.
- **Previous examples:** `docs/accessibility-manual-checklist.md` already records the `controlBorder` exception, a deliberate sub-3:1 edge.
- **Related:**
  - `plans/follow-ups/focus-alpha-skips-non-hex-colors.md`: both items edit the protocol bullet at `docs/protocol/shared-ui-theming.md:21-26`, and both concern `src/focusRingCss.ts`.
  - `plans/follow-ups/rnw-focus-glow-drops-resting-shadow.md`: its options change the same glow rules at `src/primitives/webStylesheet.ts:184-185`, and its option D draws the glow as an `outline`.
  - `plans/follow-ups/calendar-and-grid-controls-hide-focus.md`: its new browser cases expect the current glow, which options B and C here change.
- **Recommendation:** C. It keeps the soft look and gives a mark that clears 3:1.
- **Action:** decide after merge, because each option either changes the focus mark that every web user sees or records an exception to an accessibility rule, so the user must choose.
