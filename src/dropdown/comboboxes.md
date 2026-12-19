# Comboboxes

These sections extend the [Dropdown Selectors README](README.md).

## Combobox popover

Use `ComboboxPopover` plus `DropdownList` when the user keeps typing in an
existing input while results are open. This path uses a non-modal web portal so
focus stays in the input.

## Chip multi-select

Use `ComboboxMultiSelect` for removable-chip autocomplete controls. It is a full
labelled field: pass `label` / `hint` / `error` / `required` (and the shared
`labelInfo` ⓘ affordance) the same way as `DropdownSelector`, or omit `label` for
a bare control. The visible `label` names the combobox input via `aria-labelledby`,
`error` turns the control's border rose and is announced through an assertive live
region, and `required` wires `aria-required` plus the `*`:

```tsx
import { ComboboxMultiSelect } from "@firna/ui/dropdown";

<ComboboxMultiSelect
  error={bookIds.length === 0 ? "Select at least one book." : undefined}
  hint="Start typing to link the books this report should cover."
  label="Linked books"
  labelInfo="Linked books scope the report to specific ledgers. Leave it empty to include every active book."
  onChange={setBookIds}
  options={[{ label: "Greenhouse Studio", value: "book_123" }]}
  required
  values={bookIds}
/>;
```

Each option row starts with a round mark. The mark shows the option's `mark`
text, or else the first letter of its `label`, in `onSolid` on the option's
`color`, or on `primary` when the option has no `color`. On the active row of
the default `solid` highlight, the row fill is `primary` too, so the mark
swaps its colors: an `onSolid` circle with the letter in the option's `color`,
or in `primaryDeep`.

Pass `size="sm" | "md" | "lg"` to align the control with the shared input size
scale. The chip field has no dense design, so `size="xs"` draws the `sm` chips
and box. Each removal action there still has a 24 by 24px target. The target
reaches into the padding around its chip, so the chips stay 20px high in the
32px box. Inside a `TouchSurface`, the search input is itself 44px high, each
chip has a 44 by 44px removal action, and the control grows to hold them. A
`singleLine` control stays on one line in a 46px frame. In a fixed-height table
or data-grid cell, combine `size="sm"` with `singleLine`: the first selected
chip stays visible, further selections collapse into a `+N` summary, and the
control keeps the same 32px height as a compact text input instead of growing
across adjacent rows. Selected option rows are enabled toggles, so pressing a
checked row removes that value even when its chip is summarized. Pass
`autoFocus` when the control mounts as an active embedded editor; its border and
shared focus glow then match the text-input family.

Set `autoFocus` when the multi-select mounts as an in-place editor. Focus opens
the option list immediately and gives the control the same primary active border
and shared focus glow as `InputFrame`; pressing anywhere inside the control also
returns focus to its search input. Use `focusIndicator="outline"` to keep the
active border while falling back to the browser's default focus outline, or
`focusIndicator="none"` to drop the glow, the outline, and the active border
when the surrounding surface shows focus itself.

On native, a screen reader reaches the search input and each chip's Remove
button as items of their own. A press anywhere on the box focuses the search
input, through a tap target behind the chips and the input that no screen
reader reaches, because the input opens the results when it takes focus. While
the results are open, the VoiceOver escape gesture closes them and moves
VoiceOver back to the search input. From elsewhere in a `WebModalFrame` or
`Sheet` around the control, the gesture closes the most recently opened
results first. While the results are closed, the gesture passes on to the
dialog or sheet around the control. The
search input keeps its focus after a close, so typing in it, or pressing it,
opens the results again.

Override the ⓘ glyph with `labelInfoIcon` and its accessible name with
`labelInfoLabel` (defaults to `More information about {label}`); `labelInfo` needs
a `label` to anchor the button (a dev-warned no-op otherwise). For the bare,
label-less variant pass `accessibilityLabel` to name the search input (it also
overrides the `label`-derived name where `aria-labelledby` is not honoured, e.g.
iOS) — mirroring `Input`.
