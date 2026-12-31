# Date fields (`DateField` / `DateRangeField`)

Branded date inputs for React Native and React Native Web. They render an
identical styled trigger on every platform; only the _opened_ picker differs,
and a `variant` prop chooses which picker that is.

## Variants

- **`variant="calendar"` (default)** — the branded month grid.
  - **Web** renders a sage calendar popover anchored below the field — or above
    it when a whole month does not fit below (see
    [Web placement](#web-placement)) — and the trigger is an editable text
    input (type **or** pick).
  - **Native** presents the same calendar in a bottom-sheet modal with Cancel /
    Done (tap to pick). The calendar fills the width of the sheet up to 480px,
    with 44px day rows.
- **`variant="wheel"`** — an iOS-style spinning **day / month / year** wheel in a
  bottom sheet, built from our theme (not the OS picker). The trigger is a
  tap-to-open target on every platform (typing a date doesn't pair with a
  spinner). Spinning or tapping a row stages a draft; Cancel discards it and Done
  commits it. The wheel sheet uses the cross-platform `WebModalFrame`
  (`placement="bottom-sheet"`): a body portal on web and the shared
  gesture-driven bottom sheet on native. There is **no OS date-picker
  dependency**.

```tsx
<DateField label="Year ends" onChange={setIso} value={iso} variant="wheel" />
```

Ported from the accounting app's `components/date`. The accounting native picker
delegated to the OS via `@react-native-community/datetimepicker`; this shared
library has no native picker dependency, so the calendar variant renders the
shared `CalendarMonth` itself and the wheel variant renders our own
`DateWheel`.

## Components

- **`DateField`** — single date. Label + trigger + error/hint.
- **`DateInput`** — the bare trigger + its own single-date picker (no
  label/error/hint). Used by `DateField` and by each `DateRangeField` endpoint.
  Pass `autoFocus` when it mounts as an active embedded editor: web focuses the
  editable trigger and opens the calendar, while tap-only/native variants focus
  their trigger and open the sheet.
- **`DateRangeField`** — start–end range built from two independent
  `DateInput`s, with ordering validation.
- **`CalendarMonth`** — the shared, theme-driven month grid (header nav,
  Monday-first weekday row, labelled day buttons). `layout="compact"` (default)
  keeps fixed 34px day cells. `layout="fill"` shares the width of the container
  between the seven columns, with 44px rows. Every month renders six
  weeks, padded with the adjacent months' muted days, so the calendar keeps one
  size while paging — in the web popover and the native sheet alike. Clicking
  the month/year title swaps the grid for a year picker — a paged 3×4 grid of
  year buttons — so a far-off year is one jump away instead of many month
  steps. Picking a year keeps the month and returns to the day grid; it does
  not commit a date.

## Value model

- **Canonical value: ISO `YYYY-MM-DD`.** `""` means "not set".
- **Display: `D Mon YYYY`** (e.g. `4 Mar 2024`).
- **Range value: `{ start, end }`** of ISO strings.

## Sizes

`size` (`xs` / `sm` / `md` / `lg`, default `md`) sizes the **trigger** from the
shared `ControlSize` scale on `DateField`, `DateInput`, and `DateRangeField`.
The web trigger is an `InputFrame`, so it scales exactly like the text input;
the native trigger mirrors the same box height, padding, value text, and icon
diameter — so a date field and a text input stay the same height in a form. The
opened picker (calendar popover or wheel sheet) keeps its natural size. In
particular, the web calendar stays at its compact `280px` width even when its
field stretches across a wide form; it only shrinks when the viewport cannot fit
that width.

```tsx
<DateField label="Year ends" onChange={setIso} size="sm" value={iso} />
```

At `xs` the trigger is a 26px frame around a 24px input with 13px text, like the
`xs` text field. The tap trigger, which native and the web wheel variant use,
keeps its Clear action in the text field's 24 by 24px action box. Inside a
`TouchSurface`, the trigger takes the touch metrics, whatever its `size`: the
web trigger is the touch text field (a 44px input in a 46px frame), and the
native trigger is a 46px box with 16px text and 18px icons whose open button
fills the row height and whose Clear action is a 44 by 44px box with no hit
slop. `createTouchDateFieldStyles(theme)` builds the native trigger styles.

## Clearing

Clearing is **opt-in**: pass `clearable` to `DateField` / `DateInput` /
`DateRangeField` (off by default). When enabled, the trigger shows a circle-✕
clear button beside the trailing icon once a value is set. Pressing it resets the
value to `""` (unset) — bypassing the min/max clamp, since empty is the unset
sentinel — and closes the open picker (calendar popover or wheel sheet). Each
`DateRangeField` endpoint clears independently, in both variants. On web with the
calendar variant, focus returns to the now-empty input without re-opening it.
With the wheel variant on every platform — and the calendar on native — the clear
button is a sibling accessible button inside a non-accessible row Pressable, so it
captures its own touch (clearing never also opens the picker) while staying
independently reachable by VoiceOver/TalkBack alongside the open button.

`DateField` is controlled — `value` (ISO) plus `onChange: (iso) => void`.
`DateRangeField` takes `value: { start, end }` plus `onChange: (next) => void`.

```tsx
import { DateField, DateRangeField } from "@firna/ui/date";

<DateField label="Year ends" onChange={setIso} value={iso} />;

<DateRangeField label="Current period" onChange={setRange} value={range} />;
```

## Label info

Both `DateField` and `DateRangeField` accept `labelInfo` to add an ⓘ button after
the label that reveals supplementary help text in a small tooltip on press. It
reuses the shared `LabelInfo` affordance (built on `Popover`, so the bubble is
portaled and escapes overflow clipping and dismisses on outside-press/Escape).
Screen-reader users get the text from the button's own description, so it is a
sighted-user reveal that stays out of the always-read `hint`. Override the glyph
with `labelInfoIcon` and the button's accessible name with `labelInfoLabel`
(defaults to `More information about {label}`).

```tsx
<DateField
  hint="Pick a day or type it as 31 Mar 2026."
  label="Year ends"
  labelInfo="Your financial year end is the last day of your accounting period; it sets the range every report defaults to."
  onChange={setIso}
  value={iso}
/>
```

## File layout

- `dateMath.ts` — pure, timezone-safe helpers (ISO parse/format, `D Mon YYYY`
  formatting, clamp/compare, range parse/format). No React. Unit-tested.
  Includes a domain `deriveCurrentPeriod` helper the components do not use,
  kept for parity with the source.
- `monthGrid.ts` — `buildMonthGrid`, the Monday-first grid of `DayCell` weeks;
  `{ fixedWeeks: true }` pads every month to six weeks. Pure and unit-tested.
- `useDateField.ts` — shared hook: value, format, min/max clamp, typed-text
  parse, open state. No platform code.
- `types.ts` — shared overlay prop contract (`DatePickerOverlayProps`).
- `dateFieldLayers.ts` — the default web calendar portal layer and optional
  z-index override.
- `DateField.tsx` — `DateField` and the shared `FieldLabel`.
- `DateInput.tsx` — `DateInput`, the trigger with its own single-date picker.
- `DateTrigger.tsx` — the platform triggers (`WebTrigger`, `NativeTrigger` tap
  target) and the `triggerBorder` helper. `WebTrigger` renders the shared
  `InputFrame` (`@firna/ui/input`) for the editable box — the same chrome, focus
  ring, clear button, and `aria-invalid` wiring as every other text input — and
  only supplies the type-or-pick behaviour (commit-on-type, focus-to-open) plus
  the calendar suffix icon. `NativeTrigger` is a tap target, not a text input, so
  it keeps its own row layout while sharing the active border and focus glow.
- `DateRangeField.tsx` — two independent endpoints with ordering validation.
- `CalendarMonth.tsx` — the shared month grid (calendar variant).
- `DateWheel.tsx` — the shared spinning day/month/year wheel (wheel variant). A
  snap-scrolling, tappable, theme-driven three-column picker; spinning to a
  shorter month keeps a valid day and out-of-bounds dates snap back.
- `DateWheelSheet.tsx` — shared staged wheel + `WebModalFrame` bottom-sheet
  chrome (title/close header and Cancel/Done footer) for web and native.
- `DatePickerOverlay.web.tsx` — web overlay: portaled, anchored calendar popover
  (whose month scrolls when the popover is clamped) or the shared wheel sheet.
- `DatePickerOverlay.tsx` — native overlay: full-width calendar sheet or the shared
  wheel sheet, selected by `variant`.
- `dateFieldStyles.ts` / `webCalendarStyles.ts` / `wheelPickerStyles.ts` —
  `createXStyles(theme)` factories for the triggers, the calendar, and the wheel.

**Platform resolution:** the bare import `./DatePickerOverlay` resolves to the
`.tsx` (native) file for `tsc` and native bundlers; the Vite/Metro web bundle
swaps in `.web.tsx` (the Storybook config lists `.web.tsx` first). Both files
honour the `variant` prop, so the calendar/wheel choice is identical per platform.

## Theming

Styles read colors, fonts, and radii from `SharedUiThemeProvider` via
`useSharedUiTheme()` and per-component `createXStyles(theme)` factories — the
same pattern as the other components in this library. The brand accent is the
theme's `primary` / `primaryDeep` tokens.

## Web placement

The calendar needs no placement settings of its own. The shared
`DropdownPortal` measures the rendered popover before its first paint and opens
it below the field only when the whole calendar fits there; otherwise it opens
on the roomier side. A field near the bottom of the viewport or a modal
therefore gets a whole month above it instead of a calendar squeezed into the
space below.

- `CalendarMonth` renders every month as six weeks, so the calendar keeps the
  size it was measured at while the user pages months. A month that spans
  fewer weeks shows the next month's days, muted, in the remaining rows.
  Nothing under the pointer moves when paging, and a taller month never
  outgrows the room the popover was placed in.
- When neither side has room for a whole month (a short viewport with the
  field mid-screen), the popover opens clamped on the roomier side and the
  month scrolls inside it, so every week row stays reachable.

The `Date/Examples` → `Placement · flips above the bottom edge` story pins a
field near each viewport edge to show both sides.

## Web stacking (z-index)

The calendar renders through `DropdownPortal`, whose fixed body layer escapes
the field, grid, and scroll-container stacking contexts. It tracks the trigger
while the viewport or an ancestor scrolls, picks its side as described in
[Web placement](#web-placement), and owns outside-press/Escape dismissal.

`DateField`, `DateInput`, and `DateRangeField` accept a `zIndex` prop when a
consumer owns an even higher custom layer. The override is applied to the web
calendar portal and the open trigger wrappers; native calendar and wheel sheets
continue to use their modal layer. `dateFieldLayers.ts` documents and unit-tests
the default layer.

## Accessibility

- The editable web trigger carries the field label (`accessibilityLabel`) and
  opens the calendar on focus; the calendar icon is decorative (`aria-hidden`,
  `tabIndex={-1}`).
- The wheel trigger keeps only its labelled inner button in the web tab order.
  Its outer frame carries the descendant CSS focus marker, so keyboard focus
  paints the same frame-level glow in static HTML and after hydration.
- The clear button (when `clearable`) is a real labelled `button` (`Clear
<label>`) in the tab order and a11y tree — unlike the calendar icon it is a
  distinct action with no keyboard equivalent, and it only renders while there is
  a value to remove.
- Day cells are labelled `button`s (`D Mon YYYY`) with `accessibilityState`
  selected/disabled; adjacent-month and out-of-bounds days are non-selectable;
  nav buttons are labelled.
- The month/year title is a labelled `button` that toggles the year picker; its
  label states the current action (`<Month YYYY>, change year` /
  `<YYYY – YYYY>, back to month`). In the year picker the header chevrons relabel
  to `Previous years` / `Next years` and page whole year blocks, and each year is
  a labelled `button` with `accessibilityState` selected/disabled — years wholly
  outside the min/max window are non-selectable.
- Wheel rows are labelled `button`s (`Day 31`, `Month Mar`, `Year 2026`) with
  `accessibilityState` selected/disabled — tapping a row selects it without
  needing a fling, so the wheel is reachable by pointer and keyboard, not only by
  scroll. Out-of-bounds rows are disabled.
- Web dismissal: the calendar popover closes on selection, an outside press, or
  **Escape** through `DropdownPortal` (so a calendar opened above another
  surface closes first). Wheel sheets close on Cancel, Done, backdrop press,
  close-button press, or Escape/back on supported platforms; `WebModalFrame`
  owns modal focus behavior.
- The web calendar popover is a labelled `role="dialog"` (named by the field
  label). It is an anchored, non-trapping popover: the editable trigger keeps
  focus for type-or-pick, and Tab moves into the day grid, which is a single
  roving Tab stop.
- The day grid is an APG date grid on web (`role="grid"` / `row` /
  `columnheader`, with each day button inside a `gridcell`). It is keyboard
  navigable: Arrow keys move a roving focus across days (skipping non-selectable
  ones), Home/End jump to the first/last selectable day in the week, and
  PageUp/PageDown page whole months. Paging the month announces the new month to
  screen readers via a polite live region without moving focus.
- The wheel rows are keyboard operable: a focused row has a visible focus ring,
  and ArrowUp/ArrowDown step the column to the previous/next selectable row.
- Validation: the error text is programmatically associated with the trigger via
  `aria-describedby` + `aria-errormessage` (web) and the `accessibilityHint`
  (native), and is a polite live region so a newly-shown error is announced.
- The optional `labelInfo` ⓘ is a real button with an accessible name and its
  own focus ring; it carries the detail as its accessible description (announced
  on focus) while the portaled bubble is a sighted-user reveal only, so the text
  is never announced twice and never leaks into the field's name.

## Locale

The calendar is Monday-first (`en-GB`) and formats a fixed `D Mon YYYY`. A
`weekStartsOn` parameter on `buildMonthGrid` would generalise it for other
locales.

## Testing

`dateMath.ts` (including the wheel's `clampDay` / `wheelYearRange` helpers),
`monthGrid.ts`, and `dateFieldLayers.ts` are unit-tested with the repo's Node
test runner. Both the calendar and wheel variants are exercised by the Storybook
Playwright specs (`tests/browser/date-calendar.spec.ts`,
`tests/browser/date-clear.spec.ts`, and `tests/browser/date-wheel.spec.ts`)
against the `Date/Examples` stories — covering the calendar's compact width below a wider trigger, month
navigation, and day picking, plus draft staging/commit, day-and-bounds
clamping, Cancel, clearing, and the range field for the wheel. The editable
data-grid story additionally verifies that web date cells open the inline
calendar and commit without sheet actions. `tests/browser/date.spec.ts` drives
the placement story: the calendar flips above a field near the bottom edge and
keeps its exact box while paging months, opens below a field with room, and
scrolls inside the popover when a short viewport leaves neither side room for a
whole month.
