# Shared UI Theming Protocol

The theme, contrast, and focus-indicator requirements of the shared UI
library. The [shared UI component protocol](shared-ui-components.md) holds the
package boundary and links every other page.

## Theming Contract

- The library ships a default theme matching the accounting component colors.
- Consumers can override brand-sensitive tokens through a shared theme provider
  or theme creation helper.
- At minimum, the theme must expose primary color tokens:
  `primary`, `primaryDeep`, `primarySoft`, and `primaryBorder`.
- Shared semantic tokens must also cover surface, text, muted text, borders,
  danger, warning, radii, and fonts so copied components do not depend on a
  consumer theme module.
- The warning and danger accents must ship a deep variant (`amberDeep`,
  `roseDeep`, mirroring `primaryDeep`) so a tinted status fill can carry
  AA-contrast accent text; the lighter `amber` / `rose` accents fall below the
  4.5:1 text minimum on their own soft tints.
- Focus rings use the active theme primary color. On web the provider
  serializes it at alpha `0.35` plus the `4px` width through
  `--firna-focus-ring-color` and `--firna-focus-ring-width`; `domBackendCss`
  consumes those variables so static and server-rendered HTML needs no
  hydration to show keyboard focus. On native the ring is an outline, as
  [Native Focus Outline](#native-focus-outline) states.
- How a control shows keyboard focus is one `FocusIndicator` value: `ring`
  (the shared glow, the default), `outline` (no glow; the browser's default
  outline, moved onto the visible box when focus and paint live on different
  elements), or `none` (no focus styling at all). The theme's `focusIndicator`
  sets the default and every ring-bearing control's `focusIndicator` prop
  overrides it in both directions; `useFocusRing` takes the same value as its
  `indicator` option and returns the resolved `indicator`.
- `none` must remove every focus-only style the library draws for that control:
  the glow, the browser outline on the focus target and on its visible box, and
  any focus-only decoration such as an input's active border or a resize
  handle's highlight. Explicit state that is not focus — `active`, `invalid`,
  an open popover — still applies. On web the painted box carries
  `data-firna-focus-none="<target>"` (and a split control's target keeps
  `data-firna-focus-target`), with no `data-firna-focus-ring` or
  `data-firna-focus-host` marker. `domBackendCss` strips the outline from that
  focus target with zero specificity, so any focus style the caller supplies
  wins, and only under `forced-colors: none`, so forced-colors mode keeps the
  system outline. A separately focusable action inside the
  control — a clear, suffix, or chip-remove button — keeps its browser outline.
  On native, `none` draws no focus outline and drops the focus-only
  decoration.
- `none` transfers the focus indicator to the caller, which must show focus
  some other way (WCAG 2.1 — 2.4.7). Docs must present it for controls embedded
  in a surface that already shows focus, never as a way to hide focus.
- `useFocusRing` must expose its CSS markers in both spellings: `dataSet` props
  (`focusRingProps` / `focusTargetProps`) for Firna primitives and React
  Native hosts, and literal `data-*` props (`focusRingDomProps` /
  `focusTargetDomProps`) for raw DOM elements, so a web-only consumer with no
  primitive to spread onto gets the same glow. Both spellings must serialize in
  static markup, and a `self` host must never emit an `undefined` marker.
- The web theme provider must inject `domBackendCss` on the client, once per
  document and first in `<head>`, so a page that renders only the provider and
  raw DOM hosts still paints the glow. Static and server-rendered HTML keeps
  emitting `domBackendCss` in `<head>` itself; the injection is a client effect
  and never serializes.
- On web, a library control keeps both its resting shadow and its focus glow.
  The [package protocol](shared-ui-package.md#react-native-web-contract)
  defines the React Native Web (RNW) route. On that route, the library has three
  known gaps in this requirement:
  - Focus can drop a resting shadow that comes from `StyleSheet.create`.
  - At rest, such a shadow shows only while the library stylesheet comes
    before the stylesheet of `react-native-web` in the document.
  - An inline resting shadow hides the glow.
- A raw DOM host must set `--firna-focus-ring-base-shadow` for a resting
  shadow instead of `box-shadow`; the docs must say so, because an inline
  `box-shadow` outranks the glow rule while the rule still removes the browser
  outline, leaving no focus indicator at all.
- A `descendant` host's glow and outline reset must follow only its marked
  focus target. Any other focusable element inside the host — an input's clear
  button, a chip-remove button, the wheel date trigger's clear button — keeps
  the browser's own focus outline and leaves the host unlit, so keyboard users
  can tell which action Enter will activate (WCAG 2.1 — 2.4.7).
- The web theme provider serializes those variables on a `display: contents`
  boundary so its HTML is self-contained. SSR/static consumers emit
  `domBackendCss` plus a `:root` variable fallback in `<head>` before their own
  stylesheets; later equal-specificity consumer rules remain authoritative.
- That boundary is a real `<div>`. Consumers must mount the provider around
  block content — an app shell, a page, a panel — never directly inside a
  table row, a list, a paragraph, or SVG, where a `div` is invalid HTML and
  server-rendered output would fail to hydrate. The library never nests the
  provider inside its own components, and the docs must state the constraint.
- Consumer theme overrides must be shallow and predictable; unspecified tokens
  fall back to the default shared theme.
- Dark mode ships as presets, not as a mode flag: four presets are shipped (the
  accounting default and Juno, each light and dark). A theme creation helper
  must accept a base theme to extend so a branded override of a dark preset
  stays dark.
- Inverse content — text and icons on a solid accent fill — must resolve through
  a single `onSolid` token rather than a literal white, so it inverts with the
  palette.
- Solid fills invert on the dark presets: the deep accents become light and
  `onSolid` becomes the page ink-well. This keeps every token relationship
  (deep-on-soft, deep-as-fill, ramp ordering) valid in both schemes, so
  components need no scheme-specific code.
- A `scheme` field states which side of the light/dark divide a palette sits on.
  Components must not branch on it except at genuine physical-metaphor sites
  that cannot invert through tokens — today the switch knob, the skeleton sheen,
  the solid toast's hover wash, and the data grid's fixed pill colors.
- Every documented contrast obligation applies to all four presets.
- Every dialog, bottom sheet, and native calendar takes its backdrop from the
  theme's `scrim` color. The key is optional: when it is unset, each overlay
  keeps its default backdrop. The color carries its own opacity.
- Decision: `scrim` is an optional theme key, not a required color token or a
  prop of each frame. A required token breaks each consumer that builds a full
  color set, and a prop misses the overlays that the library opens itself.
- The library does not detect the OS color scheme; consumers own that wiring so
  the theme module stays free of platform imports.

## Native Focus Outline

On iOS and Android no stylesheet paints the web glow. The library draws the
focus mark of the `ring` indicator itself, as a solid outline.

- A control with the `ring` indicator shows the outline while it has focus.
  The outline goes away on blur.
- Decision: the outline appears only while the control has focus. An outline
  that stays from the first render, transparent at rest, was rejected for now.
  On the supported React Native versions it keeps a container view in each
  host that clips, and a reused one can crash. The library revisits this
  decision when a React Native release fixes that crash.
- The outline has the width of the glow, `4px` by default. It takes no layout
  space, so focus moves nothing.
- The outline sits outside the box of the control. A control that draws the
  inset glow on web draws the outline inside its box, so that an
  `overflow: hidden` ancestor does not clip it.
- The outline color is the theme's `focusOutline` color. The key is optional:
  when it is unset, the outline takes the glow color. A control's own glow
  color wins over both.
- The default outline is an exception to the rule that every documented
  contrast obligation applies to all four presets. The glow color measures
  below 3:1 against the standard surfaces of each preset, so an app that needs
  a focus indicator of 3:1 (WCAG 2.1 — 1.4.11) sets `focusOutline`.
- Decision: the default outline keeps the soft color of the web glow, and an
  app that needs 3:1 sets the key. An opaque `primary` default, which clears
  3:1, was rejected because it draws a heavier line than the web glow.
- The `outline` and `none` indicators draw no focus outline. The control keeps
  the platform's focus behavior.
- Decision: the native mark is an outline, not a shadow. React Native draws an
  outline on every Android version that it supports, while an outer shadow
  needs Android 9 (API 28) and an inset shadow needs Android 10 (API 29).
- A control shows the outline only when the platform reports its focus.
  Android reports focus from every focusable view. On iOS, React Native 0.85
  reports focus only from text inputs. So on iOS a text field shows the
  outline, and a focused pressable shows the system focus ring of Full
  Keyboard Access in its place.
