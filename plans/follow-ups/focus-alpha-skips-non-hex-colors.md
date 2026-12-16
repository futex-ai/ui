# Focus docs claim alpha for any primary color

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-16, from the branch `calummoore/native-focus-glow`, the check of review finding 6, a problem outside the scope.
- **Location:** `docs/protocol/shared-ui-theming.md:21-26`, `docs/focus-indicators.md:124-125`, `src/focusRingCss.ts:22-44` (`rgbChannels` and `focusRingColorFor`), `src/primitives/dom/shadowColor.ts`.
- **Reason:** Both doc lines are the same on `origin/main`, and the protocol line is a requirement, so its change needs the user.

- **Terms:**
  - **Focus alpha:** the opacity, 0.35 by default, at which the focus glow and the native focus outline draw the theme's `colors.primary`. The `alpha` option of `useFocusRing` changes it.
- **Background:** `focusRingColorFor(color, alpha)` composes the focus color. It calls `rgbChannels`, which parses only a `#rgb` or `#rrggbb` color. For any other color string it returns the color unchanged. The provider serializes `--firna-focus-ring-color` through the same function, and the native outline uses it too. All four presets and Bookfolio use a hex `primary`.
- **Problem:**
  - The theming protocol says "On web the provider serializes it at alpha `0.35`" (`docs/protocol/shared-ui-theming.md:21-23`). The guide says that `--firna-focus-ring-color` is `colors.primary` "composed at the standard `0.35` alpha" (`docs/focus-indicators.md:124-125`).
  - Both are false for a `primary` in another form, such as `rgb(79, 120, 100)`, `hsl(150, 21%, 39%)`, `#4f7864ff`, or `blue`. The glow is then opaque. A probe with `color: "blue"` and `alpha: 0.1` gave opaque `"blue"` on web and on native.
- **Impact if no action:** A theme author with a `primary` that is not hex gets an opaque focus ring, and the docs say otherwise.
- **Root question:** Which colors does the focus alpha change, and how does a theme author know?
- **Options:**
  - **A.** Correct the two docs: the alpha applies to a `#rgb` or `#rrggbb` `primary`, and any other color keeps its own opacity. The comments in `src/focusRing.ts` and `src/theme.tsx` already say this. Effort: Small.
  - **B.** Apply the alpha to more color forms in `focusRingColorFor`, on web and native together. Move the parser of `src/primitives/dom/shadowColor.ts`, which reads `#rgba`, `#rrggbbaa`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `black`, and `white`, to a shared module, and keep the current output for hex colors. Other named colors still pass through unchanged, so the docs also get the note of A for them. Choose whether the focus alpha replaces the color's own alpha or multiplies it: `alpha` at `src/primitives/dom/shadowColor.ts:31-34` multiplies, and `focusRingColorFor` sets the alpha of a hex color. Add unit cases for each form. Effort: Medium.
  - **C.** Use the color engine of each platform: `color-mix()` on web and `processColor` on native. This also covers named colors. Cost: a check of browser support, and a new export from the platform seam. Effort: Medium.
- **Left out:** A parser for native only: the web glow and the native outline would then give one theme two different focus colors.
- **Wider fix:** None. The `documentation` skill already requires docs to match the code.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/web-focus-glow-below-three-to-one.md`: both items edit the protocol bullet at `docs/protocol/shared-ui-theming.md:21-26`, and both concern `src/focusRingCss.ts`.
  - `plans/follow-ups/native-outline-default-contrast.md`: its **Terms** and its option C depend on the colors to which `focusRingColorFor` applies the alpha. Options B and C here change that on native too.
  - `plans/follow-ups/set-native-props-drops-style-values.md`: one of its options moves `src/primitives/dom/shadowColor.ts`, which option B here also moves. Make the moves in one pass when both go ahead.
- **Recommendation:** B. It makes the alpha work for the color forms that themes use, and it keeps one meaning on both platforms.
- **Action:** decide after merge, because the recommended option B changes the focus color of a theme whose `primary` is not hex, and it keeps the note of A for named colors, so it also narrows the alpha requirement of the theming protocol on `origin/main`.
